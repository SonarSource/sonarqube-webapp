- Read @README.md every time you start.
- Read @package.json every time you start.
- Read @nx.json every time you start.

# About this project

This project is a monorepo that contains many packages to build a SaaS Cloud and On-prem Server version of the SonarQube Frontend.

# Important skills

- `webapp-review` — review changes on the current branch or a PR for DRY violations, SOLID issues, module boundary violations, and architectural gaps. Run before opening a PR.
- `echoes-components` for working with Echoes design system `@sonarsource/echoes-react`.
- `webapp-code-sharing` for understanding the complex project organization of this NX repo.
- `webapp-testing` for understanding how to write good tests.
- `webapp-e2e` for creating, updating or debugging Cloud, Server and shared Playwright E2E scenarios.
- `webapp-private-feature` for creating or restructuring a `private/libs/feature-*` library.
- `dev-api-overrides` for creating local gitignored `.api-overrides/**/*.{ts,mjs}` MSW scenarios (grouped by subfolder) to override/augment API responses in the Vite dev server.

Load these skills only when the task actually requires them — do not load them at startup.

# NX Projects

These are the NX projects in the monorepo. You can use `webapp-code-sharing` to understand how they fit together.

```txt
feature-architecture
feature-dashboards
sq-server-features
private-sq-server-addons
sq-cloud-e2e-tests
sq-server-e2e-tests
e2e-shared-fixtures
feature-jira
feature-sca
sq-server-commons
sq-cloud
sq-server-addons
nx-automation
private-shared
feature-rules
sq-server
shared
sonarqube-webapp
```

# Testing, Linting, and running Tools

There are many configuration files for tools like linting and testing. If needed, check and read the relevent config files before deciding on what to do.

Tests can be run and targeted to a particular directory or file like so:

- `yarn nx run sq-server:test /path/to/tests`
- `yarn nx run sq-cloud:test /path/to/tests`

Other types of validation follow the pattern:

- `yarn nx run <project-name>:<script-name> <optional-args>`
- Use the `project.json` to figure out what scripts are available for which projects.

When running tests, pick the most relevent platform (cloud or server) and narrowly scope the test run to the files you've modified as tests take time to run.

For e2e (Playwright) tests, read the owning package's `AGENTS.md` and README.md in `private/sq-cloud-e2e-tests` or `private/sq-server-e2e-tests`. For workflows that dispatch or call into them, also read the Cloud package's cross-repo CI dispatch guidance.

**WARNING**: `yarn nx run sq-cloud:test` can run the entire test suite, spawning dozens of parallel worker processes that can exhaust system memory. To target a single test file safely, invoke jest directly:

```bash
node node_modules/.bin/jest -c private/apps/sq-cloud/config/jest/jest.config.js --testPathPatterns="<filename-or-pattern>"
```

This also applies when passing extra jest flags like `--updateSnapshot`. Never use `yarn nx run sq-cloud:test <path> -- --updateSnapshot` — use the direct jest invocation instead.

When writing Playwright E2E tests, use `webapp-e2e`. For frontend unit/integration tests (outside `/browse-and-verify`), use `webapp-testing`.

When starting the local dev server for browser verification, use `DEV_PROXY_AUTH=pat` with `yarn start-sqc` / `yarn start-sqs` if the app's `.env.local` is configured (see `README.md`); never read or print `SONAR_AUTH_TOKEN` values from `.env*` files.

## Lint validation

Before committing or declaring a task done, run the owning project's NX `lint-files` target on only the lint-supported files (`.js`, `.ts`, `.tsx`) you added or modified during the task. Run from the repository root:

```bash
yarn nx run <project-name>:lint-files -- "src/path/to/modified-file.ts" "src/path/to/another-modified-file.tsx"
```

- File paths are relative to the owning project root, where the target runs. Group files by project and run once per project; use explicit, quoted paths instead of `src` or broad globs.
- Keep NX caching enabled and use a consistent file order when rerunning the command. NX includes command-line arguments in the task hash, so different file lists have separate cache entries.
- **Never use `--quiet` for this validation.** Both `yarn lint` and the default NX `lint` command include `--quiet`, which hides warning-level issues. Use `lint-files`, which shows warnings and fails on them with `--deny-warnings`.
- With no file arguments, `lint-files` checks unstaged tracked files and untracked files supported by Oxlint in that project. Staged-only changes and deleted files are excluded. Use this shortcut only when it covers your task's changes and does not include unrelated user changes; otherwise pass an explicit file list. With no matching files, it exits without scanning anything.
- Fix errors and warnings in the changed code, then rerun the same targeted command. If using `--fix`, rerun without `--fix` to verify the result. Do not suppress rules or lower their severity to make validation pass.
- Include new, staged, and unstaged files you changed; exclude deleted files and unrelated user changes. Do not lint the entire repository or project for this check.
- If no changed files are supported by Oxlint, skip this check and say why. Report any remaining warnings or validation blockers explicitly.

# Commit and PR titles

Use `<JIRA-ID> <description>` with a single space and no colon—for example, `SC-60136 Exclude development flag tooling from production startup`. This overrides the default format in the `commit-and-pr` skill.

# Writing Code

- Never attempt to fix linting issues until you believe the implementation is correct.
- Always fix typescript errors
- When displaying backend or Axios errors, use `getApiErrorMessage` from `libs/shared/src/helpers/backend-errors.ts` instead of reading `response.data`, `msg`, `message`, or `errors` directly. For an already-extracted backend payload, use the appropriate `getBackendError*` helper. Preserve the existing fallback when no backend message is available.
- **MANDATORY**: Run `yarn oxfmt <file>` immediately after editing a file supported by oxfmt (such as JavaScript, TypeScript, CSS, JSON, or Markdown). For Python files, use the Python package's Black formatter instead.
- **MANDATORY**: Before committing or declaring a task done, ALWAYS run `yarn nx run sq-cloud:ts-check` (or `sq-server` as appropriate). The IDE diagnostics tool is not sufficient — it misses real TypeScript errors that `tsc --noEmit` catches in CI.

React Router 8 conventions live in `.gitar/review/conventions.md`.

When you need to use echoes components, always use the `echoes-components` skill!

@.gitar/review/general-design.md

@.gitar/review/module-boundaries.md

@.gitar/review/adapters.md

@.gitar/review/design-system.md

@.gitar/review/react-query.md

@.gitar/review/conventions.md

@.gitar/review/e2e-tests.md

@.gitar/review/server-e2e-tests.md

@.gitar/review/cloud-e2e-tests.md
