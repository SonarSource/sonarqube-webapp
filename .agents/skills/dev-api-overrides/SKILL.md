---
name: dev-api-overrides
description: Create and manage local gitignored MSW API override scenarios in .api-overrides/ for testing frontend edge cases against a running SonarQube Cloud or Server Vite dev server without complex backend setup.
---

# Local Dev API Overrides (MSW)

Use this skill when a developer asks you to simulate backend responses, edge cases, error states,
empty states, or stateful workflows (e.g. triggering a scan, failing a request, augmenting a real
response) in the running SonarQube Cloud or SonarQube Server Vite dev server.

## How it works

- Place MSW scenario files in `<repo-root>/.api-overrides/**/*.{ts,mts,mjs,js}` (gitignored).
  Subdirectories become collapsible groups in the UI (e.g. `.api-overrides/hunter-agent/*.ts`,
  `.api-overrides/sca-risks/*.ts`).
- Works automatically on normal `yarn start-sqc` / `yarn start-sqs` — **no `WITH_MOCK_API=true`
  env var and no `npx msw init` required**. (The Vite dev plugin serves `mockServiceWorker.js`
  directly from `node_modules/msw` and registers a dev-only MSW worker lazily when a scenario is
  enabled.)
- Because scenarios are loaded through Vite's dev module graph, you can write **TypeScript**
  (`.ts`), import `{ http, HttpResponse, delay, bypass, passthrough } from 'msw'`, and reuse
  existing `mocks-v2` factories or types.
- The floating **`API`** pill (bottom-right, hidden when `.api-overrides/` has no scenario files)
  lists all scenarios grouped by folder, tracks hit counts, and flags overlapping handlers.
- Toggling scenarios surgically invalidates **only** the React Query keys listed in `queryKeys` on
  the toggled scenario(s). If `queryKeys` is omitted, no automatic refetch runs — use **Invalidate
  React Query cache** or **Reload browser page** (for non-RQ bootstrap calls like
  `getGlobalNavigation` / `currentUser`) in the `⋮` menu.
- Never runs in production builds (`apply: 'serve'`).

## Scenario File Format

One `.ts` (or `.mjs`) file per toggleable scenario. The path relative to `.api-overrides/` without
its extension becomes the scenario `id` (e.g. `hunter-agent/stateful-scan`). Default-export either a
scenario object or a plain `RequestHandler[]` array:

```ts
// .api-overrides/hunter-agent/stateful-scan.ts
import { bypass, delay, http, HttpResponse } from 'msw';

let scanCount = 0;

export default {
  name: 'Hunter Agent: Stateful scan trigger',
  description: 'Augments real jobs list; POST starts a new in-progress scan',
  // React Query key prefixes to invalidate when this scenario is toggled on/off.
  // Omit if you don't want automatic refetching on toggle.
  queryKeys: [['detection-agent']],
  handlers: [
    http.get('*/detection-agent/jobs', async ({ request }) => {
      // Fetch and augment the real upstream response:
      const upstream = await fetch(bypass(request));
      const data = await upstream.json();
      if (scanCount === 0) {
        return HttpResponse.json(data, { status: upstream.status });
      }
      return HttpResponse.json({
        ...data,
        jobs: [{ id: `fake-${scanCount}`, status: 'IN_PROGRESS' }, ...(data.jobs ?? [])],
      });
    }),
    http.post('*/detection-agent/jobs', async ({ request }) => {
      await delay(300);
      const body = await request.json();
      scanCount += 1;
      return HttpResponse.json(
        { id: `fake-${scanCount}`, status: 'PENDING', echo: body },
        { status: 201 },
      );
    }),
  ],
};
```

### Fields

- `name` _(optional string)_: Display label in the toggle widget (defaults to scenario `id`).
- `description` _(optional string)_: Short explanation of what the scenario simulates.
- `queryKeys` _(optional `unknown[][]`)_: React Query key prefixes invalidated when this scenario is
  toggled on/off or edited while active (e.g. `[['sca', 'dependency-risks']]`).
- `handlers` _(required `RequestHandler[]`)_: Standard MSW v2 request handlers (`http.get`,
  `http.post`, `http.all`, etc.).
  - Return `HttpResponse.json(...)` / `new HttpResponse(...)` to override.
  - Call `await fetch(bypass(request))` to fetch and augment the real backend response.
  - Return `passthrough()` to fall through to the real backend conditionally.
  - Use `await delay(ms)` to simulate latency.
  - Use `export default [http.get(...)]` as a shorthand when you don't need `name`/`queryKeys`.

## Workflow for Authoring Scenarios

1. **Find the exact endpoint(s) and React Query key(s)**: Inspect the relevant `api/*.ts` and
   `queries/*.ts` files in the codebase so paths, query params, response shapes, and `queryKeys`
   match what the UI expects.
   - Remember **SQ Cloud** prefixes API v2 calls with `/web-api/` in dev (e.g.
     `/web-api/detection-agent/jobs`), whereas **SQ Server** uses `/api/v2/` or `/api/` (e.g.
     `/api/v2/detection-agent/jobs`). Use a shared suffix wildcard like `'*/detection-agent/jobs'`
     (without a trailing `*` that would also catch `/jobs/results`) so one handler matches both.
2. **Use `fetch(bypass(request))` when augmenting real data**: Keep real org/project/user data
   intact and tweak only the fields needed for the edge case.
3. **Group by feature in subdirectories**: Place related scenarios in a subfolder like
   `.api-overrides/hunter-agent/scan-failed.ts` or `.api-overrides/billing/trial-expired.ts` so they
   appear as a collapsible group in the widget.
4. **Tell the user how to test it**: Mention the scenario name(s) to toggle in the bottom-right
   **`API`** chip, and note whether toggling automatically refetches via `queryKeys` or needs a
   browser reload (for bootstrap/non-RQ calls).
