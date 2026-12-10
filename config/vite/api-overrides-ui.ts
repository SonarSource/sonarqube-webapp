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

import type { RequestHandler } from 'msw';
import { setupWorker, type SetupWorker } from 'msw/browser';

interface ManifestEntry {
  file: string;
  group?: string;
  id: string;
  importUrl: string;
  mtimeMs: number;
}

interface RuleSummary {
  method: string;
  path: string;
}

interface LoadedScenario {
  description?: string;
  error?: string;
  file: string;
  group?: string;
  handlers: RequestHandler[];
  id: string;
  name: string;
  queryKeys?: unknown[][];
  rules: RuleSummary[];
}

interface OverlayElements {
  bannerEl: HTMLElement;
  clearHitsBtn: HTMLElement;
  disableAllBtn: HTMLElement;
  host: HTMLElement;
  listEl: HTMLElement;
  menuEl: HTMLElement;
  panelEl: HTMLElement;
  pillEl: HTMLElement;
  pillLabelEl: HTMLElement;
  searchInputEl: HTMLInputElement;
  searchWrapEl: HTMLElement;
}

const UI_STYLES = `
  :host { all: initial; position: fixed; bottom: 16px; right: 80px; z-index: 2147483647; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  * { box-sizing: border-box; }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 999px; border: 1px solid #334155; background: #0f172a; color: #e2e8f0; font-size: 12px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); user-select: none; touch-action: none; }
  .pill.dragging { cursor: grabbing; }
  .pill:hover { background: #1e293b; }
  .pill.active { background: #b45309; border-color: #f59e0b; color: #fff; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #64748b; }
  .pill.active .dot { background: #fef08a; box-shadow: 0 0 6px #fef08a; }
  .panel { position: absolute; bottom: 40px; right: 0; width: 420px; max-width: calc(100vw - 32px); min-height: min(450px, calc(100vh - 80px)); max-height: calc(100vh - 80px); display: none; flex-direction: column; background: #0f172a; color: #e2e8f0; border: 1px solid #334155; border-radius: 10px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45); overflow: hidden; font-size: 12px; }
  .panel.align-left { right: auto; left: 0; }
  .panel.open { display: flex; }
  .header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-bottom: 1px solid #1e293b; gap: 8px; }
  .title { font-weight: 700; font-size: 13px; color: #f8fafc; }
  .actions { display: flex; align-items: center; gap: 6px; position: relative; }
  .btn { background: #1e293b; color: #cbd5e1; border: 1px solid #334155; border-radius: 6px; padding: 4px 8px; font-size: 11px; cursor: pointer; }
  .btn:hover { background: #334155; color: #fff; }
  .btn.danger { border-color: #7f1d1d; color: #fca5a5; }
  .btn.danger:hover { background: #7f1d1d; color: #fff; }
  .menu-btn { width: 26px; height: 24px; padding: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 15px; line-height: 1; }
  .menu { position: absolute; top: 30px; right: 0; width: 230px; display: none; flex-direction: column; background: #0b1220; border: 1px solid #334155; border-radius: 8px; box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5); padding: 4px; z-index: 10; }
  .menu.open { display: flex; }
  .menu-item { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; width: 100%; text-align: left; background: transparent; border: none; border-radius: 6px; padding: 7px 9px; color: #e2e8f0; cursor: pointer; }
  .menu-item:hover { background: #1e293b; }
  .menu-item-title { font-size: 12px; font-weight: 600; color: #f8fafc; }
  .menu-item-sub { font-size: 10px; color: #94a3b8; }
  .banner { padding: 8px 12px; background: #451a03; border-bottom: 1px solid #92400e; color: #fde68a; font-size: 11px; line-height: 1.4; }
  .group { display: flex; flex-direction: column; gap: 6px; }
  .group > summary { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 6px; border-radius: 6px; background: #162033; color: #cbd5e1; font-size: 11px; font-weight: 700; cursor: pointer; user-select: none; }
  .group > summary::-webkit-details-marker { display: none; }
  .group > summary::before { content: '▸'; display: inline-block; margin-right: 5px; color: #64748b; transition: transform 120ms; }
  .group[open] > summary::before { transform: rotate(90deg); }
  .group-title { display: flex; align-items: center; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .group-items { display: flex; flex-direction: column; gap: 6px; padding-left: 6px; margin-top: 6px; }
  .badge.active-count { background: #92400e; color: #fef3c7; }
  .search-wrap { padding: 8px 12px; border-bottom: 1px solid #1e293b; }
  .search { width: 100%; background: #1e293b; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 5px 8px; font-size: 12px; outline: none; }
  .search:focus { border-color: #38bdf8; }
  .list { overflow-y: auto; padding: 8px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .item { border: 1px solid #1e293b; border-radius: 8px; padding: 8px 10px; background: #131c31; }
  .item.active { border-color: #d97706; background: #1f1a10; }
  .item.error { border-color: #7f1d1d; background: #1f1215; }
  .row { display: flex; align-items: flex-start; gap: 8px; }
  .row input[type="checkbox"] { margin-top: 2px; cursor: pointer; accent-color: #f59e0b; }
  .meta { flex: 1; min-width: 0; }
  .name-line { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .name { font-weight: 600; color: #f8fafc; word-break: break-word; }
  .badges { display: inline-flex; gap: 4px; flex-shrink: 0; }
  .badge { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: #1e293b; color: #94a3b8; }
  .badge.hits { background: #064e3b; color: #6ee7b7; }
  .badge.conflict { background: #7f1d1d; color: #fecaca; }
  .desc { color: #94a3b8; margin-top: 3px; line-height: 1.35; }
  .err-msg { color: #fca5a5; margin-top: 4px; font-family: monospace; font-size: 11px; word-break: break-word; }
  details { margin-top: 5px; }
  summary { color: #64748b; cursor: pointer; font-size: 11px; }
  .rules { margin: 4px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 3px; }
  .rule { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #cbd5e1; background: #0b1220; padding: 3px 6px; border-radius: 4px; overflow-x: auto; white-space: nowrap; }
  .method { color: #38bdf8; font-weight: 700; margin-right: 5px; }
  .empty { padding: 20px 14px; text-align: center; color: #94a3b8; line-height: 1.5; }
  .empty code { background: #1e293b; color: #e2e8f0; padding: 1px 5px; border-radius: 4px; font-size: 11px; }
`;

const PANEL_TEMPLATE = `
  <div class="panel">
    <div class="header">
      <span class="title">API Overrides</span>
      <div class="actions">
        <button class="btn danger" data-action="disable-all" style="display:none">Disable all</button>
        <button class="btn menu-btn" data-action="toggle-menu" aria-label="More actions" title="More actions">&#8942;</button>
        <div class="menu">
          <button class="menu-item" data-action="refresh">
            <span class="menu-item-title">Rescan scenario files</span>
            <span class="menu-item-sub">Reload .api-overrides/ from disk</span>
          </button>
          <button class="menu-item" data-action="refetch">
            <span class="menu-item-title">Invalidate React Query cache</span>
            <span class="menu-item-sub">Refetch all mounted queries</span>
          </button>
          <button class="menu-item" data-action="reload">
            <span class="menu-item-title">Reload browser page</span>
            <span class="menu-item-sub">Reload the current page</span>
          </button>
          <button class="menu-item" data-action="clear-hits" style="display:none">
            <span class="menu-item-title">Clear hit counters</span>
            <span class="menu-item-sub">Reset matched request counts</span>
          </button>
        </div>
      </div>
    </div>
    <div class="banner" style="display:none"></div>
    <div class="search-wrap" style="display:none">
      <input class="search" type="search" placeholder="Filter scenarios..." />
    </div>
    <div class="list"></div>
  </div>
  <button class="pill" data-action="toggle-panel" title="Toggle API Overrides">
    <span class="dot"></span>
    <span class="pill-label">API</span>
  </button>
`;

const BASE = '/__api-overrides';
const SW_URL = '/__api-overrides-sw.js';
const STORAGE_KEY = 'sq.apiOverrides.activeIds';
const POS_STORAGE_KEY = 'sq.apiOverrides.rightPx';
const DEFAULT_RIGHT_PX = 80;
const EDGE_MARGIN_PX = 16;
const POLL_INTERVAL_MS = 2000;
const DRAG_THRESHOLD_PX = 4;
const EVENT_NAME = 'api-overrides:changed';

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Unknown error';
}

function escapeHtml(str: string | number | undefined): string {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readSavedRightPx(): number {
  try {
    const n = Number(localStorage.getItem(POS_STORAGE_KEY));
    return Number.isFinite(n) && n >= EDGE_MARGIN_PX ? n : DEFAULT_RIGHT_PX;
  } catch {
    return DEFAULT_RIGHT_PX;
  }
}

function readSavedActiveIds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveActiveIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota / private mode errors
  }
}

function isMswHandler(value: unknown): value is RequestHandler {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as RequestHandler).test === 'function' &&
    typeof (value as RequestHandler).run === 'function'
  );
}

function formatMethod(method: unknown): string {
  if (typeof method === 'string') {
    return method.toUpperCase();
  }
  if (method instanceof RegExp) {
    return method.source === '.+' ? 'ALL' : method.toString();
  }
  return 'ALL';
}

function formatPath(path: unknown, header: unknown): string {
  if (typeof path === 'string') {
    return path;
  }
  if (path instanceof RegExp) {
    return path.toString();
  }
  if (typeof header === 'string') {
    return header;
  }
  return '(custom predicate)';
}

function parseQueryKeys(raw: unknown): unknown[][] | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (!Array.isArray(raw) || !raw.every((k): k is unknown[] => Array.isArray(k) && k.length > 0)) {
    throw new TypeError('"queryKeys" must be an array of non-empty React Query key arrays');
  }
  return raw;
}

function summarizeRules(handlers: RequestHandler[]): RuleSummary[] {
  return handlers.map((h) => {
    const info = h.info as { header?: unknown; method?: unknown; path?: unknown } | undefined;
    return {
      method: formatMethod(info?.method),
      path: formatPath(info?.path, info?.header),
    };
  });
}

function normalizeScenario(entry: ManifestEntry, mod: unknown): LoadedScenario {
  const raw =
    mod !== null && typeof mod === 'object' && 'default' in mod
      ? (mod as { default: unknown }).default
      : mod;

  if (Array.isArray(raw)) {
    if (!raw.every(isMswHandler)) {
      throw new TypeError('Default-exported array must contain only MSW request handlers');
    }
    return {
      id: entry.id,
      file: entry.file,
      group: entry.group,
      name: entry.id,
      handlers: raw,
      rules: summarizeRules(raw),
    };
  }

  if (raw === null || typeof raw !== 'object') {
    throw new TypeError(
      'Scenario must default-export a scenario object or an array of MSW handlers',
    );
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.handlers) || !obj.handlers.every(isMswHandler)) {
    throw new TypeError(
      'Scenario must define a "handlers" array of MSW request handlers (e.g. http.get(...))',
    );
  }

  return {
    id: entry.id,
    file: entry.file,
    group: entry.group,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name : entry.id,
    description: typeof obj.description === 'string' ? obj.description : undefined,
    queryKeys: parseQueryKeys(obj.queryKeys),
    handlers: obj.handlers,
    rules: summarizeRules(obj.handlers),
  };
}

function findConflicts(scenarioList: LoadedScenario[], ids: string[]): string[] {
  const activeSet = new Set(ids);
  const seen = new Map<string, Set<string>>();
  const conflictIds = new Set<string>();

  for (const s of scenarioList) {
    if (!activeSet.has(s.id) || s.error) {
      continue;
    }
    for (const r of s.rules) {
      const key = `${r.method} ${r.path}`;
      const set = seen.get(key) ?? new Set<string>();
      set.add(s.id);
      seen.set(key, set);
    }
  }

  for (const set of seen.values()) {
    if (set.size > 1) {
      for (const id of set) {
        conflictIds.add(id);
      }
    }
  }
  return [...conflictIds];
}

function collectChangedQueryKeys(
  prevIds: string[],
  nextIds: string[],
  scenarioList: LoadedScenario[],
): unknown[][] {
  const prevSet = new Set(prevIds);
  const nextSet = new Set(nextIds);
  const changedIds = new Set<string>();
  for (const id of prevSet) {
    if (!nextSet.has(id)) {
      changedIds.add(id);
    }
  }
  for (const id of nextSet) {
    if (!prevSet.has(id)) {
      changedIds.add(id);
    }
  }
  if (changedIds.size === 0) {
    return [];
  }

  const keys: unknown[][] = [];
  for (const s of scenarioList) {
    if (changedIds.has(s.id) && Array.isArray(s.queryKeys)) {
      keys.push(...s.queryKeys);
    }
  }
  return keys;
}

function renderScenarioItem(
  s: LoadedScenario,
  activeSet: Set<string>,
  conflictSet: Set<string>,
  openDetails: Set<string>,
  hits: Record<string, number>,
  isWithMockApi: boolean,
): string {
  const isActive = activeSet.has(s.id);
  const hitCount = hits[s.id] ?? 0;
  const hasConflict = conflictSet.has(s.id);
  const isDetailsOpen = openDetails.has(s.id) ? 'open' : '';
  const hitLabel = hitCount === 1 ? 'hit' : 'hits';
  const hitBadge = hitCount > 0 ? `<span class="badge hits">${hitCount} ${hitLabel}</span>` : '';
  const handlerLabel = s.rules.length === 1 ? 'handler' : 'handlers';
  const rulesHtml = s.rules
    .map(
      (r) =>
        `<li class="rule"><span class="method">${escapeHtml(r.method)}</span>${escapeHtml(r.path)}</li>`,
    )
    .join('');

  return `
    <div class="item ${isActive ? 'active' : ''} ${s.error ? 'error' : ''}" data-item-id="${escapeHtml(s.id)}">
      <div class="row">
        <input type="checkbox" data-id="${escapeHtml(s.id)}" ${isActive ? 'checked' : ''} ${s.error || isWithMockApi ? 'disabled' : ''} />
        <div class="meta">
          <div class="name-line">
            <span class="name">${escapeHtml(s.name)}</span>
            <span class="badges">
              ${hasConflict ? '<span class="badge conflict" title="Overlaps another active scenario">overlap</span>' : ''}
              ${hitBadge}
              <span class="badge">${s.rules.length} ${handlerLabel}</span>
            </span>
          </div>
          ${s.description ? `<div class="desc">${escapeHtml(s.description)}</div>` : ''}
          ${s.error ? `<div class="err-msg">${escapeHtml(s.error)}</div>` : ''}
          ${s.rules.length > 0 ? `<details data-id="${escapeHtml(s.id)}" ${isDetailsOpen}><summary>${escapeHtml(s.file)}</summary><ul class="rules">${rulesHtml}</ul></details>` : ''}
        </div>
      </div>
    </div>
  `;
}

function buildScenarioListHtml(
  filtered: LoadedScenario[],
  activeSet: Set<string>,
  conflictSet: Set<string>,
  openDetails: Set<string>,
  closedGroups: Set<string>,
  hits: Record<string, number>,
  isWithMockApi: boolean,
): string {
  if (filtered.length === 0) {
    return `<div class="empty">
      No override scenarios found in <code>.api-overrides/</code>.<br/>
      Drop a <code>*.ts</code> or <code>*.mjs</code> MSW scenario file there and rescan from the menu.
    </div>`;
  }

  const ungrouped: LoadedScenario[] = [];
  const groups = new Map<string, LoadedScenario[]>();
  for (const s of filtered) {
    if (!s.group) {
      ungrouped.push(s);
    } else {
      const list = groups.get(s.group) ?? [];
      list.push(s);
      groups.set(s.group, list);
    }
  }

  const renderItem = (s: LoadedScenario) =>
    renderScenarioItem(s, activeSet, conflictSet, openDetails, hits, isWithMockApi);
  const parts = ungrouped.map(renderItem);

  for (const [groupName, items] of groups.entries()) {
    const groupActiveCount = items.filter((s) => activeSet.has(s.id)).length;
    const isGroupOpen = closedGroups.has(groupName) ? '' : 'open';
    const itemsHtml = items.map(renderItem).join('');
    parts.push(`
      <details class="group" data-group="${escapeHtml(groupName)}" ${isGroupOpen}>
        <summary>
          <span class="group-title">${escapeHtml(groupName)}</span>
          <span class="badges">
            ${groupActiveCount > 0 ? `<span class="badge active-count">${groupActiveCount} active</span>` : ''}
            <span class="badge">${items.length}</span>
          </span>
        </summary>
        <div class="group-items">${itemsHtml}</div>
      </details>
    `);
  }

  return parts.join('');
}

function matchesSearch(s: LoadedScenario, query: string): boolean {
  if (!query) {
    return true;
  }
  const q = query.toLowerCase();
  return (
    s.name.toLowerCase().includes(q) ||
    s.id.toLowerCase().includes(q) ||
    (s.group ?? '').toLowerCase().includes(q) ||
    (s.description ?? '').toLowerCase().includes(q)
  );
}

function queryRequired<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) {
    throw new Error(`API Overrides overlay missing element: ${selector}`);
  }
  return el;
}

function createOverlayDom(): { container: HTMLDivElement; els: OverlayElements } {
  const host = document.createElement('div');
  host.id = 'sonar-api-overrides-root';
  host.style.display = 'none';
  const shadow = host.attachShadow({ mode: 'open' });

  const styleEl = document.createElement('style');
  styleEl.textContent = UI_STYLES;
  shadow.appendChild(styleEl);

  const container = document.createElement('div');
  container.innerHTML = PANEL_TEMPLATE;
  shadow.appendChild(container);
  document.body.appendChild(host);

  return {
    container,
    els: {
      host,
      panelEl: queryRequired(container, '.panel'),
      disableAllBtn: queryRequired(container, '[data-action="disable-all"]'),
      menuEl: queryRequired(container, '.menu'),
      bannerEl: queryRequired(container, '.banner'),
      searchWrapEl: queryRequired(container, '.search-wrap'),
      searchInputEl: queryRequired<HTMLInputElement>(container, '.search'),
      listEl: queryRequired(container, '.list'),
      clearHitsBtn: queryRequired(container, '[data-action="clear-hits"]'),
      pillEl: queryRequired(container, '.pill'),
      pillLabelEl: queryRequired(container, '.pill-label'),
    },
  };
}

function bindPillDrag(
  pillEl: HTMLElement,
  getRightPx: () => number,
  onMovePosition: (px: number, persist: boolean) => void,
  onDragged: () => void,
): void {
  pillEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) {
      return;
    }
    const startX = e.clientX;
    const startRight = getRightPx();
    let dragged = false;
    pillEl.setPointerCapture(e.pointerId);

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      if (!dragged && Math.abs(dx) > DRAG_THRESHOLD_PX) {
        dragged = true;
        pillEl.classList.add('dragging');
      }
      if (dragged) {
        onMovePosition(startRight - dx, false);
      }
    };

    const onUp = (upEvent: PointerEvent) => {
      pillEl.removeEventListener('pointermove', onMove);
      pillEl.removeEventListener('pointerup', onUp);
      pillEl.removeEventListener('pointercancel', onUp);
      pillEl.classList.remove('dragging');
      if (pillEl.hasPointerCapture(upEvent.pointerId)) {
        pillEl.releasePointerCapture(upEvent.pointerId);
      }
      if (dragged) {
        onDragged();
        onMovePosition(getRightPx(), true);
      }
    };

    pillEl.addEventListener('pointermove', onMove);
    pillEl.addEventListener('pointerup', onUp);
    pillEl.addEventListener('pointercancel', onUp);
  });
}

async function importScenarioEntry(entry: ManifestEntry): Promise<LoadedScenario> {
  if (!entry.importUrl.startsWith('/@fs/')) {
    throw new Error(`Invalid scenario import URL: ${entry.importUrl}`);
  }
  const mod: unknown = await import(/* @vite-ignore */ entry.importUrl);
  return normalizeScenario(entry, mod);
}

async function matchRequestToScenario(
  scenarios: LoadedScenario[],
  request: Request,
): Promise<string | null> {
  const results = await Promise.all(
    scenarios.map(async (scenario) => {
      const handlerMatches = await Promise.all(
        scenario.handlers.map((h) => Promise.resolve(h.test({ request })).catch(() => false)),
      );
      return handlerMatches.some(Boolean) ? scenario.id : null;
    }),
  );
  return results.find((id): id is string => id !== null) ?? null;
}

function mountOverlay(): void {
  if (document.getElementById('sonar-api-overrides-root')) {
    return;
  }

  const isWithMockApi = typeof process !== 'undefined' && process.env?.WITH_MOCK_API === 'true';
  const { container, els } = createOverlayDom();

  const state = {
    scenarios: [] as LoadedScenario[],
    activeIds: readSavedActiveIds(),
    appliedActiveIds: [] as string[],
    hits: {} as Record<string, number>,
    conflicts: [] as string[],
    workerError: '',
  };
  let isOpen = false;
  let isMenuOpen = false;
  let search = '';
  let rightPx = readSavedRightPx();
  let suppressNextToggleClick = false;
  let lastListSignature = '';
  let pollTimer: number | null = null;
  let manifestSeq = 0;
  let worker: SetupWorker | null = null;
  let workerStartPromise: Promise<ServiceWorkerRegistration | undefined> | null = null;
  const moduleCache = new Map<string, LoadedScenario>();

  function applyPosition(px: number, persist: boolean): void {
    const pillWidth = els.pillEl.offsetWidth || 64;
    const maxRight = Math.max(EDGE_MARGIN_PX, window.innerWidth - pillWidth - EDGE_MARGIN_PX);
    rightPx = Math.min(maxRight, Math.max(EDGE_MARGIN_PX, Math.round(px)));
    els.host.style.right = `${rightPx}px`;
    const panelWidth = Math.min(420, window.innerWidth - EDGE_MARGIN_PX * 2);
    els.panelEl.classList.toggle(
      'align-left',
      window.innerWidth - rightPx < panelWidth + EDGE_MARGIN_PX,
    );
    if (persist) {
      try {
        localStorage.setItem(POS_STORAGE_KEY, String(rightPx));
      } catch {
        // ignore storage errors
      }
    }
  }

  applyPosition(rightPx, false);

  function getActiveScenarios(): LoadedScenario[] {
    const activeSet = new Set(state.activeIds);
    return state.scenarios.filter((s) => activeSet.has(s.id) && !s.error);
  }

  function stopPolling(): void {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function renderChrome(): void {
    const hasScenarios = state.scenarios.length > 0;
    if (!hasScenarios && isOpen) {
      isOpen = false;
      isMenuOpen = false;
      stopPolling();
    }
    els.host.style.display = hasScenarios ? '' : 'none';
    const activeCount = state.activeIds.length;
    els.panelEl.classList.toggle('open', isOpen);
    els.menuEl.classList.toggle('open', isOpen && isMenuOpen);
    els.pillEl.classList.toggle('active', activeCount > 0);
    els.pillLabelEl.textContent = activeCount > 0 ? `API (${activeCount})` : 'API';
    els.disableAllBtn.style.display = activeCount > 0 ? '' : 'none';
    els.searchWrapEl.style.display = state.scenarios.length > 4 ? '' : 'none';
    els.clearHitsBtn.style.display = Object.keys(state.hits).length > 0 ? '' : 'none';

    if (isWithMockApi) {
      els.bannerEl.style.display = '';
      els.bannerEl.textContent =
        'WITH_MOCK_API=true already owns the MSW service worker. Restart without WITH_MOCK_API to use API Overrides against the real backend.';
    } else if (state.workerError) {
      els.bannerEl.style.display = '';
      els.bannerEl.textContent = state.workerError;
    } else {
      els.bannerEl.style.display = 'none';
    }
  }

  function renderList(force = false): void {
    const signature = JSON.stringify([
      state.scenarios.map(({ handlers: _h, ...meta }) => meta),
      state.activeIds,
      state.hits,
      state.conflicts,
      search,
      isWithMockApi,
    ]);
    if (!force && signature === lastListSignature) {
      return;
    }
    lastListSignature = signature;

    const prevScrollTop = els.listEl.scrollTop;
    const openDetails = new Set(
      Array.from(els.listEl.querySelectorAll<HTMLElement>('details[open][data-id]'))
        .map((el) => el.dataset.id)
        .filter((id): id is string => id !== undefined),
    );
    const closedGroups = new Set(
      Array.from(els.listEl.querySelectorAll<HTMLElement>('details.group:not([open])[data-group]'))
        .map((el) => el.dataset.group)
        .filter((g): g is string => g !== undefined),
    );

    const filtered = state.scenarios.filter((s) => matchesSearch(s, search));
    els.listEl.innerHTML = buildScenarioListHtml(
      filtered,
      new Set(state.activeIds),
      new Set(state.conflicts),
      openDetails,
      closedGroups,
      state.hits,
      isWithMockApi,
    );
    els.listEl.scrollTop = prevScrollTop;
  }

  function render(): void {
    renderChrome();
    renderList();
  }

  async function ensureWorkerStarted(): Promise<SetupWorker | null> {
    if (isWithMockApi) {
      return null;
    }
    if (!worker) {
      worker = setupWorker();
      worker.events.on('response:mocked', ({ request }) => {
        void matchRequestToScenario(getActiveScenarios(), request).then((matchedId) => {
          if (matchedId) {
            state.hits = { ...state.hits, [matchedId]: (state.hits[matchedId] ?? 0) + 1 };
            render();
          }
        });
      });
    }
    if (!workerStartPromise) {
      workerStartPromise = worker
        .start({ serviceWorker: { url: SW_URL }, onUnhandledRequest: 'bypass', quiet: true })
        .catch((err) => {
          workerStartPromise = null;
          throw err;
        });
    }
    await workerStartPromise;
    return worker;
  }

  function setWorkerFailure(prevIds: string[], err: unknown): void {
    state.activeIds = prevIds;
    state.conflicts = findConflicts(state.scenarios, state.activeIds);
    state.workerError = `Failed to start MSW service worker: ${toErrorMessage(err)}`;
  }

  function finalizeWorkerSync(
    emitInvalidation: boolean,
    didPrune: boolean,
    prevScenarios: LoadedScenario[],
  ): void {
    state.workerError = '';
    saveActiveIds(state.activeIds);
    if (emitInvalidation || didPrune) {
      const lookup = didPrune ? [...prevScenarios, ...state.scenarios] : state.scenarios;
      const queryKeys = collectChangedQueryKeys(state.appliedActiveIds, state.activeIds, lookup);
      if (queryKeys.length > 0) {
        window.dispatchEvent(
          new CustomEvent(EVENT_NAME, { detail: { activeIds: state.activeIds, queryKeys } }),
        );
      }
    }
    state.appliedActiveIds = [...state.activeIds];
  }

  async function syncWorkerHandlers(
    emitInvalidation: boolean,
    prevScenarios: LoadedScenario[] = state.scenarios,
  ): Promise<void> {
    const validIds = new Set(state.scenarios.filter((s) => !s.error).map((s) => s.id));
    const prunedIds = state.activeIds.filter((id) => validIds.has(id));
    const didPrune = prunedIds.length !== state.activeIds.length;
    state.activeIds = prunedIds;
    state.conflicts = findConflicts(state.scenarios, state.activeIds);

    const handlers = getActiveScenarios().flatMap((s) => s.handlers);
    if (!isWithMockApi && (handlers.length > 0 || worker)) {
      const w = await ensureWorkerStarted();
      if (w) {
        w.resetHandlers(...handlers);
      }
    }
    finalizeWorkerSync(emitInvalidation, didPrune, prevScenarios);
  }

  function setScenarios(next: LoadedScenario[]): void {
    state.scenarios = next;
  }

  async function loadScenariosFromManifest(isInitial: boolean): Promise<void> {
    manifestSeq += 1;
    const seq = manifestSeq;
    const prevScenarios = state.scenarios;
    const res = await fetch(`${BASE}/manifest.json`, { cache: 'no-store' });
    const data = (await res.json()) as { scenarios?: ManifestEntry[] };
    if (seq !== manifestSeq) {
      return;
    }

    const manifest = Array.isArray(data.scenarios) ? data.scenarios : [];
    const currentUrls = new Set(manifest.map((e) => e.importUrl));
    for (const url of moduleCache.keys()) {
      if (!currentUrls.has(url)) {
        moduleCache.delete(url);
      }
    }

    let activeFileReloaded = false;
    const activeSet = new Set(state.activeIds);
    const loadOnlyActive = isInitial && !isOpen;

    const loadedScenarios = await Promise.all(
      manifest.map(async (entry): Promise<LoadedScenario> => {
        const cached = moduleCache.get(entry.importUrl);
        if (cached) {
          return cached;
        }
        if (loadOnlyActive && !activeSet.has(entry.id)) {
          return {
            id: entry.id,
            file: entry.file,
            group: entry.group,
            name: entry.id,
            handlers: [],
            rules: [],
          };
        }
        if (activeSet.has(entry.id)) {
          activeFileReloaded = true;
        }
        try {
          const scenario = await importScenarioEntry(entry);
          moduleCache.set(entry.importUrl, scenario);
          return scenario;
        } catch (err) {
          const failed: LoadedScenario = {
            id: entry.id,
            file: entry.file,
            group: entry.group,
            name: entry.id,
            handlers: [],
            rules: [],
            error: toErrorMessage(err),
          };
          moduleCache.set(entry.importUrl, failed);
          return failed;
        }
      }),
    );
    if (seq !== manifestSeq) {
      return;
    }

    setScenarios(loadedScenarios);
    const prevIds = [...state.activeIds];
    try {
      await syncWorkerHandlers(isInitial, prevScenarios);
    } catch (err) {
      setWorkerFailure(prevIds, err);
      render();
      return;
    }

    if (!isInitial && activeFileReloaded && worker) {
      const queryKeys = state.scenarios
        .filter((s) => activeSet.has(s.id) && Array.isArray(s.queryKeys))
        .flatMap((s) => s.queryKeys ?? []);
      if (queryKeys.length > 0) {
        window.dispatchEvent(
          new CustomEvent(EVENT_NAME, { detail: { activeIds: state.activeIds, queryKeys } }),
        );
      }
    }
    render();
  }

  function safeLoadManifest(isInitial: boolean): void {
    void loadScenariosFromManifest(isInitial).catch(() => undefined);
  }

  async function applyActive(nextIds: string[]): Promise<void> {
    manifestSeq += 1;
    const prevIds = [...state.activeIds];
    state.activeIds = nextIds;
    render();
    try {
      await syncWorkerHandlers(true);
    } catch (err) {
      setWorkerFailure(prevIds, err);
    }
    render();
  }

  function startPolling(): void {
    if (pollTimer !== null) {
      return;
    }
    pollTimer = window.setInterval(() => {
      if (isOpen && !document.hidden) {
        safeLoadManifest(false);
      }
    }, POLL_INTERVAL_MS);
  }

  function handleAction(action: string): void {
    if (action === 'toggle-panel') {
      if (suppressNextToggleClick) {
        suppressNextToggleClick = false;
        return;
      }
      isOpen = !isOpen;
      if (!isOpen) {
        isMenuOpen = false;
      }
      applyPosition(rightPx, false);
      renderChrome();
      if (isOpen) {
        safeLoadManifest(false);
        startPolling();
      } else {
        stopPolling();
      }
    } else if (action === 'toggle-menu') {
      isMenuOpen = !isMenuOpen;
      renderChrome();
    } else if (action === 'refresh') {
      isMenuOpen = false;
      renderChrome();
      safeLoadManifest(false);
    } else if (action === 'refetch') {
      isMenuOpen = false;
      renderChrome();
      window.dispatchEvent(
        new CustomEvent(EVENT_NAME, { detail: { activeIds: state.activeIds, queryKeys: null } }),
      );
    } else if (action === 'reload') {
      window.location.reload();
    } else if (action === 'disable-all') {
      isMenuOpen = false;
      void applyActive([]);
    } else if (action === 'clear-hits') {
      isMenuOpen = false;
      state.hits = {};
      render();
    }
  }

  container.addEventListener('click', (e) => {
    const target = (e.target as Element | null)?.closest<HTMLElement>('[data-action]');
    if (!target) {
      if (isMenuOpen && !(e.target as Element | null)?.closest('.menu')) {
        isMenuOpen = false;
        renderChrome();
      }
      return;
    }
    if (target.dataset.action) {
      handleAction(target.dataset.action);
    }
  });

  container.addEventListener('change', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') {
      return;
    }
    const { id } = input.dataset;
    if (!id) {
      return;
    }
    const current = new Set(state.activeIds);
    if (input.checked) {
      current.add(id);
    } else {
      current.delete(id);
    }
    void applyActive([...current]);
  });

  els.searchInputEl.addEventListener('input', () => {
    search = els.searchInputEl.value || '';
    renderList(true);
  });

  bindPillDrag(
    els.pillEl,
    () => rightPx,
    (px, persist) => {
      applyPosition(px, persist);
    },
    () => {
      suppressNextToggleClick = true;
    },
  );

  window.addEventListener('resize', () => {
    applyPosition(rightPx, false);
  });

  document.addEventListener('pointerdown', (e) => {
    if (isOpen && !e.composedPath().includes(els.host)) {
      isOpen = false;
      isMenuOpen = false;
      stopPolling();
      renderChrome();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') {
      return;
    }
    if (isMenuOpen) {
      isMenuOpen = false;
      renderChrome();
    } else if (isOpen) {
      isOpen = false;
      stopPolling();
      renderChrome();
    }
  });

  safeLoadManifest(true);
}

mountOverlay();
