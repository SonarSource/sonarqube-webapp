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

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build, createServer } from 'vite';
import {
  API_OVERRIDES_BASE_PATH,
  API_OVERRIDES_SW_PATH,
  API_OVERRIDES_VIRTUAL_ID,
  apiOverrides,
  scanScenarioManifest,
} from './api-overrides.ts';

const HTTP_OK = 200;
const HTTP_FORBIDDEN = 403;

test('scanScenarioManifest scans nested .ts/.mjs files, follows symlinks, and guards against cycles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'api-overrides-scan-'));
  const externalDir = await mkdtemp(join(tmpdir(), 'api-overrides-ext-'));
  try {
    await mkdir(join(dir, 'hunter-agent'));
    await mkdir(join(dir, '.hidden'));
    await writeFile(join(dir, 'root.ts'), 'export default [];');
    await writeFile(join(dir, 'edge#1.mjs'), 'export default [];');
    await writeFile(join(dir, 'hunter-agent', 'scan-failed.mjs'), 'export default [];');
    await writeFile(join(dir, '.hidden', 'ignored.ts'), 'export default [];');
    await writeFile(join(dir, 'ignored.json'), '{}');

    await writeFile(join(externalDir, 'linked.ts'), 'export default [];');
    await symlink(join(externalDir, 'linked.ts'), join(dir, 'hunter-agent', 'linked.ts'));
    await symlink(dir, join(dir, 'hunter-agent', 'loop'));

    const entries = scanScenarioManifest(dir);
    assert.deepEqual(
      entries.map((e) => ({ id: e.id, file: e.file, group: e.group })),
      [
        { id: 'edge#1', file: 'edge#1.mjs', group: undefined },
        { id: 'hunter-agent/linked', file: 'hunter-agent/linked.ts', group: 'hunter-agent' },
        {
          id: 'hunter-agent/scan-failed',
          file: 'hunter-agent/scan-failed.mjs',
          group: 'hunter-agent',
        },
        { id: 'root', file: 'root.ts', group: undefined },
      ],
    );
    assert.match(entries[0].importUrl, /\/@fs\/.*edge%231\.mjs\?t=\d+$/);

    for (const entry of entries) {
      assert.match(entry.importUrl, /^\/@fs\/.*\?t=\d+$/);
      assert.ok(entry.mtimeMs > 0);
    }

    assert.deepEqual(scanScenarioManifest(join(dir, 'does-not-exist')), []);
  } finally {
    await rm(dir, { recursive: true, force: true });
    await rm(externalDir, { recursive: true, force: true });
  }
});

test('Vite dev server plugin serves MSW worker, manifest, virtual UI, and skips prod builds', async () => {
  const appDir = await mkdtemp(join(tmpdir(), 'api-overrides-app-'));
  const overridesDir = join(appDir, '.api-overrides');
  await mkdir(join(overridesDir, 'hunter-agent'), { recursive: true });
  await writeFile(
    join(appDir, 'index.html'),
    '<!doctype html><html><body><script type="module" src="/main.js"></script></body></html>',
  );
  await writeFile(join(appDir, 'main.js'), 'console.log("app");');
  await writeFile(
    join(overridesDir, 'hunter-agent', 'demo.ts'),
    `import { http, HttpResponse } from 'msw';
export default {
  name: 'Demo',
  handlers: [http.get('/api/demo', () => HttpResponse.json({ ok: true }))],
};`,
  );

  await writeFile(join(appDir, 'msw-browser-stub.js'), 'export const setupWorker = () => ({});');

  const server = await createServer({
    root: appDir,
    configFile: false,
    logLevel: 'silent',
    resolve: { alias: { 'msw/browser': join(appDir, 'msw-browser-stub.js') } },
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    plugins: [apiOverrides({ dir: overridesDir, workspaceRoot: appDir })],
  });

  try {
    await server.listen();
    const addr = server.httpServer?.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Wrapper Service Worker at root scope
    const swRes = await fetch(`${baseUrl}${API_OVERRIDES_SW_PATH}`);
    assert.equal(swRes.status, HTTP_OK);
    assert.match(swRes.headers.get('content-type') ?? '', /javascript/);
    const swText = await swRes.text();
    assert.match(swText, /importScripts\('\/__api-overrides\/mockServiceWorker\.js'\)/);
    assert.match(swText, /\/web-api/);

    // 2. MSW mockServiceWorker.js served directly from node_modules/msw
    const mswRes = await fetch(`${baseUrl}${API_OVERRIDES_BASE_PATH}/mockServiceWorker.js`);
    assert.equal(mswRes.status, HTTP_OK);
    const mswText = await mswRes.text();
    assert.match(mswText, /Mock Service Worker|INTEGRITY_CHECKSUM/);

    // 3. Manifest returns scanned scenarios for loopback and rejects external hosts
    const manifestRes = await fetch(`${baseUrl}${API_OVERRIDES_BASE_PATH}/manifest.json`);
    assert.equal(manifestRes.status, HTTP_OK);
    const manifest = await manifestRes.json();
    assert.equal(manifest.scenarios.length, 1);
    assert.equal(manifest.scenarios[0].id, 'hunter-agent/demo');
    assert.equal(manifest.scenarios[0].group, 'hunter-agent');

    const tunnelStatus = await new Promise((resolve, reject) => {
      const req = httpRequest(
        {
          hostname: '127.0.0.1',
          port: addr.port,
          path: `${API_OVERRIDES_BASE_PATH}/manifest.json`,
          headers: { Host: 'demo.ngrok-free.app' },
        },
        (res) => {
          res.resume();
          resolve(res.statusCode);
        },
      );
      req.on('error', reject);
      req.end();
    });
    assert.equal(tunnelStatus, HTTP_FORBIDDEN);

    // 4. HTML injects virtual UI module script src and Vite compiles the TypeScript overlay
    const uiScriptSrc = `/@id/__x00__${API_OVERRIDES_VIRTUAL_ID}`;
    const html = await (await fetch(`${baseUrl}/`)).text();
    assert.match(html, new RegExp(`src="${uiScriptSrc}"`));
    const uiRes = await fetch(`${baseUrl}${uiScriptSrc}`);
    assert.equal(uiRes.status, HTTP_OK);
    const uiEntry = await uiRes.text();
    const uiImportMatch = /import\s+["']([^"']+api-overrides-ui\.ts)["']/.exec(uiEntry);
    assert.ok(uiImportMatch, `Expected import of api-overrides-ui.ts in: ${uiEntry}`);
    const compiledUiRes = await fetch(`${baseUrl}${uiImportMatch[1]}`);
    assert.equal(compiledUiRes.status, HTTP_OK);
    const compiledUiCode = await compiledUiRes.text();
    assert.match(compiledUiCode, /setupWorker/);
    assert.match(compiledUiCode, /sonar-api-overrides-root/);

    // 5. Production build omits the dev-only plugin completely
    const outDir = join(appDir, 'dist');
    await build({
      root: appDir,
      configFile: false,
      logLevel: 'silent',
      build: { outDir },
      plugins: [apiOverrides({ dir: overridesDir, workspaceRoot: appDir })],
    });
    const builtHtml = await readFile(join(outDir, 'index.html'), 'utf8');
    assert.doesNotMatch(builtHtml, /api-overrides/);
  } finally {
    await server.close();
    await rm(appDir, { recursive: true, force: true });
  }
});
