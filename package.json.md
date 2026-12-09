# These are comments to the package.json file

## dependencies

### @aws-sdk/client-cloudwatch-logs

AWS SDK v3 CloudWatch Logs client — used by `sq-cloud-metrics` to push metrics to CloudWatch Logs for long-term trend tracking.

### @gitbook/embed

Embeds the SonarSource documentation Assistant in sq-cloud and registers the POC's browser-side read-only tools.

The `@gitbook/embed` patch passes the iframe origin and window to `bidc`. The `bidc` patch
accepts a connection only from that window and origin, and sends messages to that origin.
These patches keep unrelated pages from opening a tool channel in the signed-in browser tab.

### @xyflow/react

React-based interactive graph visualization library used by `feature-architecture` to render nodes, edges, handles, and controls for the architecture diagram, and to manage pan/zoom/selection interactions.

### cron-parser

Parses scheduled Remediation Agent recurrence rules to calculate the next run with timezone and daylight-saving support.

### @launchdarkly/client-testing-plugin

Provides SQC tests with the official LaunchDarkly client, React provider, and flag overrides.

### @launchdarkly/react-sdk

LaunchDarkly SDK for React used by sq-cloud to manage feature flags.

### mixpanel-browser

Mixpanel browser SDK used by sq-cloud to send auto-capture events and replays to Mixpanel.

Cloud imports the documented `mixpanel-browser/src/loaders/loader-module-with-async-modules` entry
so optional recorder and targeting scripts load on demand. Vite URL imports emit both standalone
scripts from the pinned npm package as content-hashed build assets, keeping their bytes tied to
our deployment and the core SDK version. Only analytics API requests use the `/mp-api` proxy.
The SDK owns loading, sampling, and targeting. A shared declaration re-exports the package's public
types to supply the default export omitted by this entry's declaration in 2.84.0. The base Jest
configuration transforms the SDK's ESM source. No package patch or internal API integration is used.
Known upstream limitation: recording can start after consent is withdrawn during a module download.

### react-dnd

React drag and drop library used by the editable-multigrid component for drag-and-drop functionality in dashboard layouts.

### react-dnd-html5-backend

HTML5 backend for react-dnd, providing native HTML5 drag and drop support for the editable-multigrid component.

### react-markdown

Library to parse markdown into react components

### rehype-raw

Plugin to parse raw html string, into html tree. Used by react markdown

### remark-gfm

Plugin to support GitHub Flavoured Markdown. Used by react markdown

### valibot

Schema validation library used by sq-cloud to validate dashboard and widget configuration (e.g. project dashboard layout and widget props) with TypeScript enum support and proper type inference.

## devDependencies

### @aws-sdk/client-cloudwatch

Used by `.github/scripts/report-bundle-metrics/send-bundle-metrics.js` to send metrics to CloudWatch.

### @hey-api/openapi-ts

Generates the checked-in SonarQube Cloud TypeScript types and Axios SDK from the merged OpenAPI contract, and the SonarQube Server types and Axios SDK from the Community OpenAPI specification.

The `@hey-api/json-schema-ref-parser/js-yaml` resolution keeps its exact transitive dependency on the nearest complete vulnerability fix.

### eslint

Not used as a linter. The ESLint plugins and ESLint core rules that Oxlint loads as JS plugins import it, and the local rule tests use its `RuleTester`.

### eslint-plugin-jest-dom (patched)

`eslint-plugin-jest-dom@5.5.0` uses the deprecated `context.getSourceCode()` API that was removed in ESLint v10, causing a hard crash at lint time. We apply a yarn patch (`config/patches/eslint-plugin-jest-dom-npm-5.5.0-2554d97d16.patch`) that replaces all `context.getSourceCode()` / `(0, _context.getSourceCode)(context)` calls with the ESLint 10-compatible `context.sourceCode` across every rule file. No upstream fix has been released yet.

### @cyclonedx/cdxgen

Library used to generate CycloneDX SBOM.

### rolldown

Provides the Oxc parser (`rolldown/parseAst`) and native `RolldownMagicString` used by the Vite plugins in `config/vite/` that replace the former Babel transforms: `emotion-styled-targets` (Emotion component selector targets and dev labels) and `qa-component-attribute` (`data-component` attributes). Aligned with the Rolldown version used by Vite.

### @sonar/scan

SonarQube scanner used by CI and the Cloud e2e helpers.

### @sprig-technologies/sprig-browser

Used by sq-cloud to show feedback forms created on the Sprig platform to our users.

### @swc-contrib/mut-cjs-exports

SWC plugin that makes CJS exports mutable (`configurable: true`) so that `jest.spyOn` can override re-exported bindings. Without it, SWC's strict `Object.defineProperty` descriptors prevent Jest from redefining module namespace properties.

### @swc/jest

Jest transformer that uses SWC instead of Babel for transpilation. Used by sq-server and sq-cloud tests for faster TypeScript and JSX compilation.

### @swc/plugin-emotion

SWC plugin that replicates the Emotion Babel plugin — adds auto-labels and source maps to `css`/`styled` calls so that snapshot serialization via `@emotion/jest/serializer` produces deterministic class names under SWC (note: generated hashes differ from the Babel plugin's, so existing snapshots referencing component selectors must be regenerated).

### @tanstack/react-query-devtools

Used in development mode to facilitate the debugging Tanstack Query's cache and state.

### @tony.ganchev/eslint-plugin-header

Replaces eslint-plugin-header, which has been abandoned.

### @typescript-eslint/rule-tester

Used to test our custom lint rules in `./eslint-local-rules`. The rules use the ESLint rule API, which Oxlint runs as JS plugins.

### vite-tsconfig-paths

Vite plugin used to resolve TypeScript path aliases from tsconfig files.

### agentation

Tool to do UI annotations that are used by LLM do generate code changes.
See https://www.agentation.com/ for more details.
Add agentation-mcp config with `yarn dlx agentation-mcp init`. Start it with `yarn dlx agentation-mcp server`.

### cheerio

Used by sq-cloud-e2e-tests to load SAML files.

### env-cmd

Used by sq-cloud-e2e-tests to easily provide environment variables when running e2e tests.

### glob

Finds files matching patterns in validation scripts, Jest configuration, and Cloud test-metrics reporting. The direct dependency is pinned to 15.0.0, which includes the fix for CVE-2026-118773.

### http-proxy-middleware

Used by sq-cloud to proxy websockets correctly.

### jest-watch-typeahead

Used in jest config files to improve the jest watch mode.

### knip

Finds unused files, dependencies, and exports across the monorepo. Configured in `knip.json` with plugins for Nx, Vite, Jest, ESLint, Playwright, Tailwind, and MSW. Run via `yarn knip` for the full graph or `yarn knip:production` for production-only analysis. Production patterns end in `!`; test and mock-only files are explicitly excluded there, while Knip ignores `@internal` exports in production and preserves `@public` exports as API surface. Production runs also ignore exports used within their declaring file, since their implementation is live production code even when the export exists only for tests. Knip treats re-exports as internally referenced under this option as well, so unused re-exports in intermediate barrel files are a known production-report blind spot; the full-graph run continues to report unnecessary exports that have no external consumers. Install the recommended [Knip VS Code extension](https://marketplace.visualstudio.com/items?itemName=webpro.vscode-knip) (`webpro.vscode-knip`) for inline diagnostics while editing. Validate jobs run `yarn knip:report`, which writes a shared Sonar report at `build/reports/knip/external-issues.json` for import via `sonar.externalIssuesReportPaths` (each product scan imports only issues on files in its own `sonar.sources`). Run `yarn test-knip-report` for reporter unit tests.

The Knip scripts prefix the command with `NX_DAEMON=false`. Knip loads tool configs (e.g. `jest.config.ts` via the Jest plugin), which can invoke Nx APIs and trip the background Nx daemon — often surfacing as `Daemon process terminated and closed the connection`. Disabling the daemon for read-only Knip runs is the [documented workaround](https://knip.dev/reference/known-issues#nx-daemon); it does not affect normal `yarn nx` usage.

### openapi-merge-cli

Combines the Enterprises and Organizations OpenAPI contracts, applying their gateway paths and stable conflict prefixes before client generation.

### msw

Used to mock API requests in tests and dev mode.

### otpauth

Used by sq-cloud-e2e-tests to generate TOTP codes when logging in github or bitbucket.

### postcss-calc

Simplifies CSS `calc()` expressions in the shared Vite configuration.

### oxlint

Lints the repository using `.oxlintrc.json`. Rules missing from Oxlint, or whose native implementation behaves differently, run through the ESLint plugins loaded as Oxlint JS plugins from `config/oxlint/`.

### oxlint-tsgolint

Runs Oxlint's type-aware rules (the `typescript/no-unsafe-*` family, `no-floating-promises`, …) with the TypeScript-Go backend.

### @typescript/native and typescript

`@typescript/native` is an alias of `typescript@7`. It provides the `tsc` binary that the `ts-check` targets run.

TypeScript 7.0 has no stable compiler API yet, so `typescript` is aliased to `@typescript/typescript6`. It re-exports TypeScript 6 for tools that import `typescript`, such as typescript-eslint, `ts-node`, `@swc-node/register` and `@hey-api/openapi-ts`, and installs its binary as `tsc6`. This is the side-by-side setup recommended in the TypeScript 7.0 release notes. Remove the alias once these tools support the TypeScript 7 API.

Yarn 4.18.0 or later is required. Yarn 4.17.1 tolerates the failure of its built-in TypeScript patch on TypeScript 7, and 4.18.0 links `tsc` from `@typescript/native` rather than from the TypeScript 6 package hoisted as `@typescript/old`. With older Yarn versions `ts-check` can silently run TypeScript 6. Yarn still reports a `YN0066` warning for `@typescript/typescript6` because the patch does not apply to the wrapper. The patch is only needed for Plug'n'Play, and this repository uses the `node-modules` linker.

Until TypeScript 7.1, editors need the TypeScript 7 extension (`TypeScriptTeam.native-preview`) to type-check with TypeScript 7: it is recommended in `.vscode/extensions.json` and enabled with `js/ts.experimental.useTsgo`. `js/ts.tsdk.path` points at `node_modules/@typescript/old/lib`, the TypeScript 6 install, so that VS Code's built-in TypeScript support keeps working without the extension. The wrapper has no `tsserver.js`. The extension ignores `js/ts.tsdk.path` values that contain `tsserver.js`, so `typescript.native-preview.tsdk` points it at `@typescript/native`, even though that setting is deprecated. Without it, the extension's "Use Workspace Version" prompt rewrites `js/ts.tsdk.path` in the tracked settings. Do not commit changes the extension's version picker or its Disable command make to these settings; to opt out, disable the extension for the workspace.

`@typescript/native` is in Knip's `ignoreDependencies` because Knip attributes the `tsc` binary to the `typescript` package.

## resolutions

### @typescript-eslint/utils

`@nx/eslint-plugin@22.x` bundles its own nested `@typescript-eslint/utils@8.19.0`, which still imports `FlatESLint` from `eslint/use-at-your-own-risk` — an export removed in ESLint v10. The root-level `@typescript-eslint/utils@8.61.1` has the fix (nullish-coalescing fallback to `eslint.ESLint`). This resolution forces the fixed version everywhere, preventing the nested stale copy from being installed.

### @sentry/browser

This package is needed for any worker.ts functions outside of react and reports to sentry from the browser

### @sentry/vite-plugin

A Vite plugin that provides source map and release management support for Sentry.

### @tailwindcss/vite

Tailwind CSS v4 Vite plugin used by the SQS and SQC Vite builds to compile Tailwind CSS.

### @types/d3-selection

d3-zoom expects @types/d3-selection@3.0.x, so it may install a different version that breaks type resolution.
We force it to use the explicit version we declare (3.0.11)

### adm-zip

`sonarqube-scanner@4.3.8` still depends on `adm-zip@0.5.17`, which is reported as vulnerable on the SonarQube dependency-risks page. We keep the scanner on 4.3.8 because the repository imports it programmatically in the sq-cloud e2e helpers, and force `adm-zip@0.6.1` across transitive deps instead of taking a scanner major bump just to clear that archive dependency.

### axios

`@sonar/scan@5.1.0` pins `axios@1.21.0`, which is affected by [CVE-2026-144616](https://www.cve.org/CVERecord?id=CVE-2026-144616). The resolution updates that scanner dependency to `1.22.0`, matching the webapp. Remove it once the scanner requests a fixed version.

### body-parser

`@cyclonedx/cdxgen` pins `body-parser@2.3.0`, which is affected by CVE-2026-111181. The resolution updates that exact version to `2.4.0`. Remove it once cdxgen requests a fixed version.

### browserslist

Several build-time dependencies (`autoprefixer`, `core-js-compat`, `webpack`, and the direct root dependency) can otherwise resolve different `browserslist` patch versions, including versions reported as vulnerable on the SonarQube dependency-risks page. We pin `browserslist@4.28.8` everywhere so the browser-targeting toolchain stays aligned on the same fixed version.

### css-what

`cheerio@1.2.0` (also used by `@cyclonedx/cdxgen`) pulls in `cheerio-select@2.1.0` and `css-select@5.1.0`, which both request `css-what@^6.1.0` (affected by CVE-2026-141399, fixed in `8.1.0`). Neither `cheerio` nor `cheerio-select` has released a version accepting `css-what` v8 yet. The scoped resolution overrides `css-what@npm:^6.1.0` to `8.1.0` (ESM-only, supported by Node 24's `require(esm)` with unchanged `parse`/`SelectorType`/`AttributeAction` API). Remove it once `cheerio` and `cheerio-select` accept `css-what@^8.1.0` without the resolution.

### debug

We have many transitive dependencies that depend on debug and versions before ^4.3.0 have a vulnerability reported by Mend. It's to hard to track down all the dependencies that would need to be updated to ensure it's at the right version without a resolution.

### glob

The `glob` resolution defaults all consumers to 14.0.2, matching our direct dependency. The preceding `glob@npm:^7.1.4` exception keeps consumers of the older API on 7.2.3. Order matters: Yarn uses the first matching resolution, so keep the exception before the general `glob` entry. These transitive dependencies come from Jest, coverage tooling, cdxgen, Sentry build tooling, CTRF, and native-build/cache tooling.

[CVE-2026-118773](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) affects glob versions from 9.0.0 through 14.0.1: canceled asynchronous walks can continue traversing directories after an abort or timeout. Version 14.0.2 fixes this behavior. The exception preserves the existing glob 7 consumers, which are outside this advisory's affected range and require its older API.

These overrides cross major versions, so changes require checking test discovery, coverage file selection, and affected build/cache consumers. Remove the general override when parent dependencies accept a fixed version without it, and remove the glob 7 exception when no consumers require that API. New glob 7 dependency descriptors need their own exception before the general entry.

### jsdom

We patch jsdom to allow to mock the window.location objects in tests following the recommendations from jest team here: https://jestjs.io/blog#known-issues

### nwsapi

This is a dependency of jsdom and is a CSS selectors Engine, it can have a big impact on test performance.
Its versioning is closely tied to jsdom, to update it we should instead update jsdom or jest-environment-jsdom.

This is necessary, because more recent patch versions are broken.
(For instance: [2.2.14](https://github.com/dperini/nwsapi/issues/135))

### parse5

We pin all transitive `parse5` dependencies to 8.1.1 to fix CVE-2026-133245. The latest `cheerio@1.2.0` (also used by `@cyclonedx/cdxgen`) and `jest-environment-jsdom@30.5.2` still require parse5 7 through Cheerio and jsdom 26, so updating their transitive dependencies within the supported ranges cannot fix these paths. The `rehype-raw` path uses the updated `hast-util-raw@9.2.1`, which accepts parse5 8. Remove the resolution when all dependency paths accept and resolve to 8.1.1 or later without it.

### protobuf & protobufjs-cli

These packages are used to maintain contract validation between the frontend and analyzer in the architecture feature. the cli package is specifically used for the generation of the validation code and associated types.

### semver

We force all direct and transitive consumers to use semver v7 because older major versions have had Mend vulnerability findings. Keep this resolution even when a consumer declares a v6 range; removing it would reintroduce v6 into the dependency graph.

### undici

`@cyclonedx/cdxgen` and `nx` pin `undici@7.28.0` and `undici@7.29.0`, respectively. The resolutions update those exact pins to `7.30.5`. Cheerio’s existing `^7.19.0` range resolves to `7.30.5` through the lockfile. Remove each resolution once its parent requests a fixed version.

### yaml

We have multiple transitive dependencies on yaml and some before 2.0.0 have Mend vulnerabilities.
