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

import { readFileSync } from 'node:fs';
import type { ClientRequest, IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { TLSSocket } from 'node:tls';
import { parseEnv } from 'node:util';
import { type ConfigEnv, loadEnv, type Plugin, type ProxyOptions } from 'vite';
import { resolveDevHttps } from './dev-https.ts';

const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1'];
const LOOPBACK_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]'];
const NOTIFICATIONS_PATH = '/__dev_proxy/notifications';
const PAT_REQUIRED = 'DEV_PROXY_AUTH=pat requires';
const SONAR_API_ROUTE = '^/api(?:/|\\?|$)';
const CLOUD_API_V2_ROUTE = '^/web-api(?:/|\\?|$)';
const SESSION_ACTION = /^\/api\/authentication\/(?:login|logout)\/?$/i;

export async function resolveDevProxy(config: ConfigEnv, root: string, cloud = false) {
  const isDev = config.command === 'serve' && !config.isPreview;
  const env = isDev
    ? loadEnv(config.mode, root, ['DEV_PROXY_AUTH', 'HTTPS', 'PROXY'])
    : process.env;
  const mode = isDev ? env.DEV_PROXY_AUTH?.toLowerCase() || 'cookie' : 'cookie';
  if (mode !== 'cookie' && mode !== 'pat') {
    throw new Error('DEV_PROXY_AUTH must be cookie or pat.');
  }

  if (mode === 'cookie') {
    const target = (env.PROXY || 'http://localhost:9000').replace(/\/$/, '');
    const cookieNotificationsPath =
      isDev && cloud && !target.includes('localhost') ? NOTIFICATIONS_PATH : undefined;
    const routes: Record<string, ProxyOptions> = { '/api': { target, changeOrigin: true } };
    if (cookieNotificationsPath) {
      // Cookie startup can still use the legacy target if Cloud navigation is unavailable.
      const advertised =
        target.startsWith('https://') && process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0'
          ? await discoverNotifications(target, false).catch(() => undefined)
          : undefined;
      const notifications =
        advertised ??
        new URL(
          target
            .replace(/^https?/, 'wss')
            .replace(/(\/)([a-z-]*\.io)/, '$1notifications.$2')
            .replace('core', 'notifications'),
        );
      routes[`^${cookieNotificationsPath}$`] = makeNotificationsRoute(
        notifications,
        URL.parse(target)?.origin ?? target,
      );
    }
    return {
      target,
      routes,
      cookieNotificationsPath,
      https: config.command === 'serve' ? resolveDevHttps(env, target) : undefined,
    };
  }

  const token = readAuthToken(root, config.mode)?.trim();
  if (!token || !/^[a-zA-Z0-9._~+/-]+=*$/.test(token)) {
    throw new Error(`${PAT_REQUIRED} a valid SONAR_AUTH_TOKEN.`);
  }

  const upstream = validateTarget('PROXY', env.PROXY);
  const target = upstream.href.replace(/\/$/, '');
  const routes: Record<string, ProxyOptions> = {
    [SONAR_API_ROUTE]: makePatRoute(target, token, SESSION_ACTION),
  };
  if (cloud) {
    const { apiV2, notifications } = await discoverCloudTargets(upstream, target);
    routes[CLOUD_API_V2_ROUTE] = {
      ...makePatRoute(apiV2.href.replace(/\/$/, ''), token),
      rewrite: (url) => url.replace(/^\/web-api/, '') || '/',
    };
    routes[`^${NOTIFICATIONS_PATH}$`] = makeNotificationsRoute(
      notifications,
      upstream.origin,
      token,
    );
  }

  const plugin: Plugin = {
    name: 'local-dev-proxy-pat',
    configResolved({ server }) {
      const { host, middlewareMode } = server;
      const loopback =
        host === undefined ||
        host === false ||
        host === 'localhost' ||
        (typeof host === 'string' && LOOPBACK_ADDRESSES.includes(host));
      if (!loopback || middlewareMode) {
        throw new Error(
          `${PAT_REQUIRED} Vite to listen on loopback only (localhost, 127.0.0.1, or ::1), with middleware mode disabled.`,
        );
      }
    },
  };

  return {
    target,
    routes,
    https: resolveDevHttps(env, target),
    pat: {
      plugin,
      notificationsPath: cloud ? NOTIFICATIONS_PATH : undefined,
      server: { cors: false as const, allowedHosts: [] },
    },
  };
}

function makeNotificationsRoute(target: URL, upstreamOrigin: string, token?: string): ProxyOptions {
  return {
    target: target.origin,
    changeOrigin: true,
    secure: true,
    ws: true,
    prependPath: false,
    rewrite: () => target.pathname,
    bypass(req, res) {
      if (res) {
        return false;
      }
      if (token) {
        return guardRequest(req);
      }
      const { host, origin } = req.headers;
      if (!host || (origin !== `http://${host}` && origin !== `https://${host}`)) {
        return false;
      }
    },
    configure(proxy) {
      proxy.on('proxyReqWs', (request) => {
        if (token) {
          authorize(request, token);
        }
        request.setHeader('Origin', upstreamOrigin);
      });
    },
  };
}

function readAuthToken(root: string, mode: string) {
  // Read only the token separately because Vite logs resolved values under vite:env debugging.
  if (process.env.SONAR_AUTH_TOKEN !== undefined) {
    return process.env.SONAR_AUTH_TOKEN;
  }
  for (const file of [`.env.${mode}.local`, `.env.${mode}`, '.env.local', '.env']) {
    const contents = readFileSyncIfExists(join(root, file));
    const token = contents === undefined ? undefined : parseEnv(contents).SONAR_AUTH_TOKEN;
    if (token !== undefined) {
      return token;
    }
  }
}

function readFileSyncIfExists(path: string) {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }
}

async function discoverCloudTargets(upstream: URL, target: string) {
  const allowInsecureLoopback = upstream.protocol === 'http:';
  if (!allowInsecureLoopback && process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new Error(`${PAT_REQUIRED} TLS verification for Cloud proxy discovery.`);
  }

  const [config, notifications] = await Promise.all([
    fetchProxyConfig<{ api?: { v2?: unknown } }>(
      `${target}/static_configuration/configuration.json`,
    ),
    discoverNotifications(target, allowInsecureLoopback),
  ]);
  const apiV2 = validateTarget('the advertised api.v2 URL from PROXY', config?.api?.v2, {
    allowInsecureLoopback,
  });
  return { apiV2, notifications };
}

async function discoverNotifications(target: string, allowInsecureLoopback: boolean) {
  const navigation = await fetchProxyConfig<{ settings?: Record<string, unknown> }>(
    `${target}/api/navigation/global`,
  );
  return validateTarget(
    'the advertised sonar.notifications.url from PROXY',
    navigation?.settings?.['sonar.notifications.url'],
    { websocket: true, allowInsecureLoopback },
  );
}

async function fetchProxyConfig<T>(url: string) {
  // Fetch configuration without credentials or redirects from the configured upstream.
  const context = `Cloud proxy discovery failed for ${url}`;
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) }).catch(
    (error: unknown) => {
      const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
      const reason = cause instanceof Error ? cause.message : 'request failed';
      throw new Error(`${context} (${reason}).`, { cause: error });
    },
  );
  if (!response.ok) {
    throw new Error(`${context} (HTTP ${response.status}).`);
  }
  return response.json().catch(() => {
    throw new Error(`${context} (invalid JSON response).`);
  }) as Promise<T>;
}

function validateTarget(
  name: string,
  value: unknown,
  { websocket = false, allowInsecureLoopback = true } = {},
) {
  const url = typeof value === 'string' ? URL.parse(value) : null;
  const secure = websocket ? 'wss:' : 'https:';
  const insecure = websocket ? 'ws:' : 'http:';
  if (
    !url ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== secure &&
      !(
        allowInsecureLoopback &&
        url.protocol === insecure &&
        LOOPBACK_HOSTNAMES.includes(url.hostname)
      ))
  ) {
    const loopbackHint = allowInsecureLoopback
      ? ` (${insecure.slice(0, -1)} is allowed on loopback)`
      : '';
    throw new Error(
      `${PAT_REQUIRED} ${name} to be a ${secure.slice(0, -1)} URL without credentials, query, or fragment${loopbackHint}.`,
    );
  }
  return url;
}

function makePatRoute(target: string, token: string, sessionAction?: RegExp): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    secure: true,
    followRedirects: false,
    bypass: guardRequest,
    configure(proxy) {
      proxy.on('proxyReq', (request, incoming) => {
        if (!sessionAction?.test(getPath(incoming))) {
          authorize(request, token);
        }
      });
      proxy.on('proxyRes', (response, incoming) => {
        if (!sessionAction?.test(getPath(incoming))) {
          response.headers['cache-control'] = 'no-store';
          delete response.headers['set-cookie'];
        }
      });
    },
  };
}

function getPath(req: IncomingMessage) {
  const path = req.url?.split('?', 1)[0] ?? '';
  try {
    return decodeURIComponent(path);
  } catch {
    return '';
  }
}

function guardRequest(req: IncomingMessage, res?: ServerResponse) {
  const path = getPath(req);
  // Avoid paths the proxy or upstream can normalize outside the selected route.
  const segments = path.split('/');
  const validPath =
    path &&
    !path.includes('\\') &&
    !path.includes('//') &&
    !segments.includes('.') &&
    !segments.includes('..');
  if (!validPath || !isLocalRequest(req, !res)) {
    if (!res) {
      return false;
    }
    res
      .writeHead(403)
      .end('PAT mode requires a request from the local Vite origin and a valid path.');
    return req.url;
  }
  // The HTTP proxy skips its proxyReq hook for Expect requests.
  delete req.headers.expect;
}

function isLocalRequest(req: IncomingMessage, websocket: boolean) {
  const { localPort, remoteAddress } = req.socket;
  const loopback =
    remoteAddress === '::ffff:127.0.0.1' || LOOPBACK_ADDRESSES.includes(remoteAddress ?? '');
  const tls = req.socket instanceof TLSSocket;
  const port = localPort === (tls ? 443 : 80) ? '' : `:${localPort}`;
  const host = req.headers[':authority'] ?? req.headers.host;
  if (
    !loopback ||
    !localPort ||
    typeof host !== 'string' ||
    !LOOPBACK_HOSTNAMES.some((hostname) => host === `${hostname}${port}`)
  ) {
    return false;
  }

  const localOrigin = `${tls ? 'https' : 'http'}://${host}`;
  const { origin, referer, 'sec-fetch-site': fetchSite } = req.headers;
  if (fetchSite !== undefined && fetchSite !== 'same-origin') {
    return false;
  }
  if (origin !== undefined || websocket) {
    return origin === localOrigin;
  }
  return (
    (req.method === 'GET' || req.method === 'HEAD') &&
    (fetchSite === 'same-origin' ||
      (referer !== undefined && URL.parse(referer)?.origin === localOrigin))
  );
}

function authorize(request: ClientRequest, token: string) {
  request.removeHeader('Cookie');
  request.removeHeader('X-XSRF-TOKEN');
  request.setHeader('Authorization', `Bearer ${token}`);
}
