/*
 * SonarQube
 * Copyright (C) 2009-2025 SonarSource Sàrl
 * mailto:info AT sonarsource DOT com
 *
 * This program is free software; you can redistribute it and/or
 * modify it under the terms of the GNU Lesser General Public
 * License as published by the Free Software Foundation; either
 * version 3 of the License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 * Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with this program; if not, write to the Free Software Foundation,
 * Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.
 */

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, posix, relative, resolve as resolvePath, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

export const API_OVERRIDES_BASE_PATH = '/__api-overrides';
export const API_OVERRIDES_SW_PATH = '/__api-overrides-sw.js';
export const API_OVERRIDES_VIRTUAL_ID = 'virtual:api-overrides-ui';
const RESOLVED_VIRTUAL_ID = `\0${API_OVERRIDES_VIRTUAL_ID}`;
const DEFAULT_DIR_NAME = '.api-overrides';
const SCENARIO_EXTENSIONS = new Set(['.ts', '.mts', '.mjs', '.js']);

export interface ApiOverrideManifestEntry {
  file: string;
  group?: string;
  id: string;
  importUrl: string;
  mtimeMs: number;
}

export interface ApiOverridesPluginOptions {
  /** Absolute path to the `.api-overrides` directory. Defaults to `<workspaceRoot>/.api-overrides`. */
  dir?: string;
  /** Workspace root used to resolve the default `.api-overrides` directory. */
  workspaceRoot?: string;
}

function resolveEntryKind(
  entry: { isDirectory: () => boolean; isFile: () => boolean; isSymbolicLink: () => boolean },
  fullPath: string,
): 'dir' | 'file' | 'skip' {
  if (entry.isDirectory()) {
    return 'dir';
  }
  if (entry.isFile()) {
    return 'file';
  }
  if (!entry.isSymbolicLink()) {
    return 'skip';
  }
  try {
    const target = statSync(fullPath);
    if (target.isDirectory()) {
      return 'dir';
    }
    return target.isFile() ? 'file' : 'skip';
  } catch {
    return 'skip';
  }
}

function collectScenarioFiles(
  rootDir: string,
  currentDir = rootDir,
  visitedDirs = new Set<string>([realpathSync(rootDir)]),
): string[] {
  const entries = readdirSync(currentDir, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      continue;
    }
    const fullPath = join(currentDir, entry.name);
    const kind = resolveEntryKind(entry, fullPath);

    if (kind === 'dir') {
      let realDir: string;
      try {
        realDir = realpathSync(fullPath);
      } catch {
        continue;
      }
      if (!visitedDirs.has(realDir)) {
        visitedDirs.add(realDir);
        results.push(...collectScenarioFiles(rootDir, fullPath, visitedDirs));
      }
    } else if (kind === 'file' && SCENARIO_EXTENSIONS.has(extname(entry.name))) {
      results.push(relative(rootDir, fullPath).split(sep).join(posix.sep));
    }
  }

  return results.sort((a, b) => a.localeCompare(b));
}

function toFsImportUrl(fullPath: string, mtimeMs: number): string {
  const normalized = fullPath.split(sep).join(posix.sep);
  const encoded = normalized
    .split(posix.sep)
    .map((segment) => encodeURIComponent(segment))
    .join(posix.sep);
  const prefixed = encoded.startsWith('/') ? encoded : `/${encoded}`;
  return `/@fs${prefixed}?t=${mtimeMs}`;
}

export function scanScenarioManifest(dir: string): ApiOverrideManifestEntry[] {
  if (!existsSync(dir)) {
    return [];
  }

  return collectScenarioFiles(dir).map((file) => {
    const ext = extname(file);
    const id = file.slice(0, -ext.length);
    const dirPart = dirname(file);
    const group = dirPart === '.' ? undefined : dirPart;
    const fullPath = join(dir, file);
    let mtimeMs = 0;
    try {
      mtimeMs = Math.trunc(statSync(fullPath).mtimeMs);
    } catch {
      // keep 0 if file disappeared mid-scan
    }
    return {
      id,
      file,
      group,
      mtimeMs,
      importUrl: toFsImportUrl(fullPath, mtimeMs),
    };
  });
}

function loadMswServiceWorkerScript(): string {
  const require = createRequire(import.meta.url);
  const mswPkgPath = require.resolve('msw/package.json');
  const swPath = join(dirname(mswPkgPath), 'lib', 'mockServiceWorker.js');
  return readFileSync(swPath, 'utf8');
}

function getWrapperServiceWorkerScript(): string {
  // Bypass non-API Vite dev-server requests (HMR, JS/TS modules, CSS) before MSW touches them.
  return `self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/web-api')) {
      event.stopImmediatePropagation();
      return;
    }
  }
});
importScripts('${API_OVERRIDES_BASE_PATH}/mockServiceWorker.js');
`;
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLoopbackHost(hostHeader: string | undefined): boolean {
  if (!hostHeader) {
    return false;
  }
  const hostname = hostHeader.replace(/:\d+$/, '').toLowerCase();
  return LOOPBACK_HOSTS.has(hostname);
}

function sendText(res: ServerResponse, status: number, contentType: string, body: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

/**
 * Dev-only (`apply: 'serve'`) Vite plugin that exposes local gitignored
 * `.api-overrides/**\/*.{ts,mts,mjs,js}` MSW scenario files to a floating browser
 * toggle overlay. Never runs during production builds.
 */
export function apiOverrides(options: ApiOverridesPluginOptions = {}): Plugin {
  const workspaceRoot = options.workspaceRoot ?? resolvePath(process.cwd());
  const overridesDir = options.dir ?? resolvePath(workspaceRoot, DEFAULT_DIR_NAME);
  const uiDir = dirname(fileURLToPath(import.meta.url));
  const uiModulePath = resolvePath(uiDir, 'api-overrides-ui.ts');
  let cachedMswWorkerScript: string | undefined;

  return {
    name: 'sonar-api-overrides',
    apply: 'serve',

    config(userConfig) {
      const rootDir = resolvePath(userConfig.root ?? process.cwd());
      return {
        server: {
          fs: {
            allow: [rootDir, workspaceRoot, uiDir],
          },
        },
      };
    },

    resolveId(id) {
      if (id === API_OVERRIDES_VIRTUAL_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
      return undefined;
    },

    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        return `import ${JSON.stringify(uiModulePath)};`;
      }
      return undefined;
    },

    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'module', src: `/@id/__x00__${API_OVERRIDES_VIRTUAL_ID}` },
          injectTo: 'body',
        },
      ];
    },

    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const pathname = (req.url ?? '/').split('?')[0];

        if (pathname === API_OVERRIDES_SW_PATH && req.method === 'GET') {
          sendText(
            res,
            200,
            'application/javascript; charset=utf-8',
            getWrapperServiceWorkerScript(),
          );
          return;
        }

        if (
          pathname === `${API_OVERRIDES_BASE_PATH}/mockServiceWorker.js` &&
          req.method === 'GET'
        ) {
          cachedMswWorkerScript ??= loadMswServiceWorkerScript();
          sendText(res, 200, 'application/javascript; charset=utf-8', cachedMswWorkerScript);
          return;
        }

        if (pathname === `${API_OVERRIDES_BASE_PATH}/manifest.json` && req.method === 'GET') {
          if (!isLoopbackHost(req.headers.host)) {
            sendText(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
            return;
          }
          const scenarios = scanScenarioManifest(overridesDir);
          sendText(res, 200, 'application/json; charset=utf-8', JSON.stringify({ scenarios }));
          return;
        }

        next();
      });
    },
  };
}
