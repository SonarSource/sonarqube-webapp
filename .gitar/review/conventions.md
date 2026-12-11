# Codebase Conventions

## Naming and style

- Use meaningful names for constants, functions, and components.

## API endpoints

- Write the full API endpoint path at each usage site, repeating the base path when needed. Do not assemble endpoint paths from separate constants (for example, `${API_BASE}/search`); literal paths such as `/api/issues/search` remain searchable across repositories.

## Localization

- New code using the legacy `translate` or `translateWithParameters` helpers — should use `formatMessage` or `<FormattedMessage>` instead.
- Do not use default messages in code. Only use a key.
- Put messages shared by both products in the matching catalog under `libs/shared/src/l10n/messages/` or, for private features, `private/libs/shared/src/l10n/messages/`. Put product-specific messages under `private/apps/sq-cloud/src/l10n/messages/` for SQC or `libs/sq-server-commons/src/l10n/messages/` for SQS. Keep the aggregate entry points free of translation values.
- If a new localization key is added, call it out in the summary.
- Inside functional components: `const { formatMessage } = useIntl()` — always destructure, never store the `intl` object and call `.formatMessage()` on it.
- Outside functional components (helpers, utils): use `const intl = getIntl()` instead.
- Prefer rich translations over fragmented ones — pass a render function instead of a nested translate call:

```tsx
// Avoid — fragmented
<FormattedMessage
  id="foo.description"
  values={{
    link: (
      <DocumentationLink to={DocLink.Foo}>
        {translate('foo.description.link')}
      </DocumentationLink>
    ),
  }}
/>

// Prefer — rich translation
<FormattedMessage
  id="foo.description"
  values={{
    link: (text) => (
      <DocumentationLink to={DocLink.Foo}>{text}</DocumentationLink>
    ),
  }}
/>
```

## React components

- Use functional components and TypeScript interfaces — no class components.
- Use declarative JSX.
- Use function declarations, not `const`, for components.
- Always prefer `export { ComponentName }` over `export default ComponentName` — prevents renaming at import.

## Testing

- For new features or changes to user-visible behavior, check whether existing
  Cloud, Server or shared E2E scenarios need updates. Flag stale journeys or
  assertions and missing coverage for crucial core happy paths sensitive to
  UI/backend integration, following the [E2E coverage policy](e2e-tests.md).
  Do not require a new E2E for every feature; unit or frontend integration tests
  should cover other paths. The PR should explain the coverage decision and
  actual validation.
- Prefer testing-library assertions over snapshot tests when the behavior is easily assertable.
- Private feature tests in public test files must be wrapped in `// BEGIN-PRIVATE-FEATURE-TESTS` / `// END-PRIVATE-FEATURE-TESTS` markers.
- ALWAYS use `await selector.find()` instead of `waitFor()` when looking for a possibly not-yet-rendered selector.

## React Router 8

- Import routing APIs from `react-router`. Reserve `react-router/dom` for DOM-only APIs such as `RouterProvider`.
- If a screen already uses the shared router abstraction (`useRouter`, `withRouter`, `router.push`, `router.replace`, `router.setSearchParams`, `location.query`), keep using it instead of introducing parallel raw React Router hooks.
- Prefer `router.push()` for user-driven navigation that should add a history entry.
- Prefer `router.replace()` or `setSearchParams(..., { replace: true })` for redirects, canonicalization, and URL-state synchronization that should not add Back-button noise.
- Reach for raw `navigate()` only when you intentionally need history moves such as `navigate(-1)` / `navigate(1)`, or other React Router behavior that the shared `push` and `replace` helpers do not model.
- In tests, prefer `renderWithRouter()` and `renderWithRoutes()` from `libs/shared/src/helpers/test-utils.tsx`. Use `routerMode: 'browser'` when you need BrowserRouter history or transition behavior; otherwise keep the default memory-router setup.

## Dependencies

- New dependencies added to `package.json` without a corresponding entry in `package.json.md`.

## Diff hygiene

- Flag no-value stylistic changes like adding blank lines, reordering imports, or reformatting untouched code — these add noise to the diff without improving the code.
