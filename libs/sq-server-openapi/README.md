# SonarQube Server OpenAPI

Import generated operations and types from `~sq-server-openapi`. Both Server builds use the
Enterprise specification for names and types. Community sends requests for operations listed
in the Community specification. Other calls return an error before they reach Axios. By default
the promise rejects. With `throwOnError: false`, it resolves with the SDK error instead.

Hey API can renumber generated names when the Enterprise spec contains duplicate operation IDs.

The generated SDK is checked in under `src/generated/`. Run `yarn generate-api` from the root of
the full checkout to regenerate both editions.

The standalone `~sq-server-openapi-community` client continues to use the Community
specification for its own names, types, and operations.
