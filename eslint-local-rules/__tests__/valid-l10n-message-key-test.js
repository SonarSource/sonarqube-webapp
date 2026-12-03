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

const { RuleTester } = require('eslint');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { default: validL10nMessageKey } = require('../valid-l10n-message-key');

const testKeys = ['known.only'];
const opts = [{ knownKeys: testKeys }];

const ruleTester = new RuleTester({
  languageOptions: {
    parser: require('@typescript-eslint/parser'),
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
});

ruleTester.run('valid-l10n-message-key', validL10nMessageKey, {
  valid: [
    ...[
      'settings',
      'license.activate_offline',
      'overview.page',
      'views.all',
      'branches',
      'issue.tags',
      'ai_capabilities_server.vortex.title',
      'ai_capabilities_server.vortex.description',
      'ai_capabilities_server.vortex.verify',
      'ai_capabilities_server.vortex.enable.title',
      'ai_capabilities.title',
      'about',
    ].map((key) => ({
      code: `import { FormattedMessage } from 'react-intl'; const message = <FormattedMessage id="${key}" />;`,
      options: [{ platform: 'server' }],
    })),
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        const message = <FormattedMessage id="dashboard.delete_section_confirm" values={{ name: 'Overview' }} />;
      `,
      options: [{ platform: 'server' }],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => <FormattedMessage id="known.only" />;
      `,
      options: opts,
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => <FormattedMessage id={notStatic} />;
      `,
      options: opts,
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        const k = 'dynamic';
        export const X = () => {
          useIntl().formatMessage({ id: k });
          return null;
        };
      `,
      options: opts,
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ descriptor: {} });
          return null;
        };
      `,
      options: opts,
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          const { formatMessage: fm } = useIntl();
          fm({ id: 'known.only' });
          return null;
        };
      `,
      options: opts,
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          const intl = useIntl();
          intl.formatMessage({ id: 'known.only' });
          return null;
        };
      `,
      options: opts,
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => <FormattedMessage id={\`prefix.\${suffix}.suffix\`} />;
      `,
      options: opts,
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'known.values' }, { package: 'npm' });
          return null;
        };
      `,
      options: [
        {
          knownMessages: { 'known.values': 'Package {package}' },
        },
      ],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'known.ambient' }, { count: 2 });
          return null;
        };
      `,
      options: [
        {
          knownMessages: { 'known.ambient': '{productName} has {count} projects' },
          ignoreList: ['productName'],
        },
      ],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'known.wrapper' });
          return null;
        };
      `,
      options: [
        {
          knownMessages: { 'known.wrapper': '{instance} has {pull_requests}' },
          ignoreListByMessage: {
            'known.wrapper': ['instance', 'pull_requests'],
          },
        },
      ],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        const values = { ...dynamicValues };
        export const X = () => (
          <FormattedMessage id="known.values" values={values} />
        );
      `,
      options: [
        {
          knownMessages: { 'known.values': 'Package {package}' },
        },
      ],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage(
            { id: 'portfolios.breakdown.item_count' },
            { count: 1 },
          );
          return null;
        };
      `,
      options: [{ platform: 'cloud' }],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage(
            { id: 'known.plural' },
            { count: 2, userName: 'John' },
          );
          return null;
        };
      `,
      options: [
        {
          knownMessages: {
            'known.plural': '{count, plural, offset:1 one {# item for {userName}} other {# items}}',
          },
        },
      ],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        const part = 'x';
        export const X = () => <FormattedMessage id={'abc.' + part + '.def'} />;
      `,
      options: opts,
    },
  ],
  invalid: [
    {
      code: `import { FormattedMessage } from 'react-intl'; const message = <FormattedMessage id="key_missing_from_all_source_catalogs" />;`,
      options: [{ platform: 'server' }],
      errors: [
        { messageId: 'unknownKeyServer', data: { key: 'key_missing_from_all_source_catalogs' } },
      ],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => <FormattedMessage id="missing.key" />;
      `,
      options: opts,
      errors: [{ messageId: 'unknownKeyCloud', data: { key: 'missing.key' } }],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'missing.fm' });
          return null;
        };
      `,
      options: opts,
      errors: [{ messageId: 'unknownKeyCloud', data: { key: 'missing.fm' } }],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'known.values' }, { package: 'npm' });
          return null;
        };
      `,
      options: [
        {
          knownMessages: { 'known.values': 'Version {package} is supported for {packageName}' },
        },
      ],
      errors: [
        {
          messageId: 'missingMessageValues',
          data: { key: 'known.values', placeholders: 'packageName' },
        },
      ],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage(
            { id: 'portfolios.breakdown.item_count' },
            { total: 1 },
          );
          return null;
        };
      `,
      options: [{ platform: 'cloud' }],
      errors: [
        {
          messageId: 'missingMessageValues',
          data: {
            key: 'portfolios.breakdown.item_count',
            placeholders: 'count',
          },
        },
      ],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => (
        <FormattedMessage
          id="known.values"
          defaultMessage="The package is supported"
          values={{ package: 'npm' }}
        />
      );
      `,
      options: [
        {
          knownMessages: {
            'known.values': 'Version {package} is supported for {packageName}',
          },
        },
      ],
      errors: [
        {
          messageId: 'missingMessageValues',
          data: { key: 'known.values', placeholders: 'packageName' },
        },
      ],
    },
    {
      code: `
        import { FormattedMessage } from 'react-intl';
        export const X = () => <FormattedMessage id="missing.server" />;
      `,
      options: [{ knownKeys: testKeys, platform: 'server' }],
      errors: [{ messageId: 'unknownKeyServer', data: { key: 'missing.server' } }],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'project_dashboard.list.toast.edit_success' });
          return null;
        };
      `,
      options: [{ platform: 'server' }],
      errors: [
        {
          messageId: 'missingMessageValues',
          data: {
            key: 'project_dashboard.list.toast.edit_success',
            placeholders: 'dashboardName',
          },
        },
      ],
    },
    {
      code: `
        import { useIntl } from 'react-intl';
        export const X = () => {
          useIntl().formatMessage({ id: 'project_dashboard.list.toast.edit_success' });
          return null;
        };
      `,
      options: [{ platform: 'shared' }],
      errors: [
        {
          messageId: 'missingMessageValues',
          data: {
            key: 'project_dashboard.list.toast.edit_success',
            placeholders: 'dashboardName',
          },
        },
      ],
    },
  ],
});

const repoRoot = path.resolve(__dirname, '../..');
const dashboardKey = 'dashboard.top_list.aria_label';
const architectureKey = 'architecture.page.dashboard.has_disabled_rules';
const missingKey = 'key_missing_from_all_source_catalogs';
const hasCloudCatalog = existsSync(path.join(repoRoot, 'private/apps/sq-cloud/src/l10n/messages'));
const hasCommercialCatalog = existsSync(
  path.join(repoRoot, 'private/libs/sq-server-addons/src/l10n.ts'),
);
const filenames = {
  Cloud: 'private/apps/sq-cloud/src/example.tsx',
  Server: 'apps/sq-server/src/example.tsx',
  Shared: 'libs/feature-dashboards/src/example.tsx',
  PrivateShared: 'private/libs/feature-architecture/src/example.tsx',
  Compass: 'private/libs/feature-vortex-dashboard/src/compass/example.tsx',
  Vortex: 'private/libs/feature-vortex-dashboard/src/components/example.tsx',
};

function catalogCase(product, key, values = '') {
  return {
    name: `${product}: ${key}`,
    filename: path.join(repoRoot, filenames[product]),
    code: `import { useIntl } from 'react-intl'; useIntl().formatMessage({ id: '${key}' }${values});`,
  };
}

function unknownCatalogKey(product, key) {
  return {
    ...catalogCase(product, key),
    errors: [{ messageId: `unknownKey${product}`, data: { key } }],
  };
}

const editions = hasCommercialCatalog ? { public: false, commercial: true } : { public: false };

describe.each(Object.entries(editions))('real catalogs (EDITION=%s)', (edition, commercial) => {
  beforeAll(() => {
    jest.replaceProperty(process, 'env', { ...process.env, EDITION: edition });
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  ruleTester.run('valid-l10n-message-key', validL10nMessageKey, {
    valid: [
      catalogCase('Server', dashboardKey, ', { limit: 5 }'),
      ...(commercial ? [catalogCase('Server', architectureKey)] : []),
      ...(hasCloudCatalog
        ? [
            catalogCase('Cloud', dashboardKey, ', { limit: 5 }'),
            catalogCase('Cloud', architectureKey),
            catalogCase('Shared', dashboardKey, ', { limit: 5 }'),
            catalogCase('Compass', 'compass.alpha_callout.title'),
            ...(hasCommercialCatalog
              ? [
                  catalogCase('PrivateShared', architectureKey),
                  catalogCase(
                    'PrivateShared',
                    'architecture.page.dashboard.last_analysis',
                    ", { date: 'today' }",
                  ),
                ]
              : []),
          ]
        : []),
    ],
    invalid: [
      unknownCatalogKey('Server', missingKey),
      {
        ...catalogCase('Server', dashboardKey),
        errors: [
          {
            messageId: 'missingMessageValues',
            data: { key: dashboardKey, placeholders: 'limit' },
          },
        ],
      },
      ...(!commercial ? [unknownCatalogKey('Server', architectureKey)] : []),
      ...(hasCloudCatalog
        ? [
            unknownCatalogKey('Cloud', missingKey),
            unknownCatalogKey('Shared', missingKey),
            unknownCatalogKey('Shared', 'license.activate_offline'),
            unknownCatalogKey('Shared', 'onboarding.create_organization.url'),
            unknownCatalogKey('Shared', architectureKey),
            ...(hasCommercialCatalog
              ? [
                  unknownCatalogKey('PrivateShared', 'onboarding.create_organization.url'),
                  unknownCatalogKey('PrivateShared', 'license.activate_offline'),
                  {
                    ...catalogCase('Vortex', 'compass.alpha_callout.title'),
                    errors: [
                      {
                        messageId: 'unknownKeyPrivateShared',
                        data: { key: 'compass.alpha_callout.title' },
                      },
                    ],
                  },
                ]
              : []),
          ]
        : []),
    ],
  });
});
