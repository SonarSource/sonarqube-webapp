# Translation catalogs

Product-specific translations are maintained directly in source catalogs:

- Cloud: `private/apps/sq-cloud/src/l10n/messages/<group>.json`.
- Server: `libs/sq-server-commons/src/l10n/default/<group>.json`.

| Group          | Contents                                                                     |
| -------------- | ---------------------------------------------------------------------------- |
| administration | Organizations, enterprises, settings, users, permissions, and administration |
| dictionary     | Common words and generic labels                                              |
| billing        | Billing and licenses                                                         |
| onboarding     | Onboarding, onboarding dashboard, and tutorials                              |
| projects       | Projects, branches, analysis, source viewer, activity, and project settings  |
| quality        | Rules, profiles, gates, issues, hotspots, and Clean Code Taxonomy            |
| security       | Dependencies, architecture, agents, AI capabilities, and security reports    |
| measures       | Metrics, measures, overview, dashboards, and summaries                       |
| portfolios     | Portfolios, portfolio dashboards, and views                                  |
| shared         | Common messages and namespaces outside the feature groups                    |

Keep each key in one source catalog unless a product intentionally overrides a shared message.
Both products load cross-product shared catalogs first, then the product-local
`shared.json`, then the product-specific feature catalogs. Later catalogs win on duplicate keys.
When both products use the same public message for the same purpose, put it in
`libs/shared/src/l10n/messages/<group>.json` and add the catalog to the `index.ts`
in that directory. Both products import the index rather than the individual JSON files.
Put shared private messages in
`private/libs/shared/src/l10n/messages/<group>.json`. Cloud imports those directly;
commercial Server gets them through the addons bridge, which is empty in Community
Build. Leave product-specific messages in the product catalogs.

Cloud's `l10n/messages.ts` and Server's `l10n/default.ts` assemble their catalogs.
The Server app supplies private messages to `l10n/default.ts` through the addons
bridge. Existing translation lookup APIs, dynamic message IDs, and Server backend/plugin
translation precedence remain unchanged. The same source modules are used in
production, development, and localization tooling. Cloud tests continue using an
empty catalog by default, with an explicit alias for tests needing real values.

The Node localization validator and Server `.properties` exporter use the same
catalogs and register the catalog aliases before loading them. The exporter uses
commercial catalogs when the private sources are present, unless `EDITION=public`
is set.

Run `yarn nx run private-config:validate-l10n` to check the configured shared keys
for missing entries or value differences between Cloud and Server. Both product
CI workflows and `yarn validate` include this target. Its cache tracks the
validator and both products' aggregate modules and feature catalogs.

## Chunk configuration

`translation-catalogs.js` contains ordinary chunk configuration, not a Vite plugin.
It assigns each product catalog a `messages-<group>-<hash>.js` chunk. Public and
private shared catalogs use `messages-shared-` and `messages-private-shared-`
prefixes so catalogs with the same group stay separate. The configuration neither
transforms source nor generates catalogs. Cloud emits these files at its output
root; Server places them under `js/`.

A translation edit changes its data chunk. Without chunk import maps, the changed
filename still propagates through importing application chunks. That separate
application-wide caching work does not require changing translation loading.
