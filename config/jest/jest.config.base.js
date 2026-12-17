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

const esModules = [
  '@gitbook/embed',
  'mixpanel-browser',
  'd3',
  'd3-array',
  'd3-scale',
  'd3-drag',
  'highlightjs-',
  '@sonarsource/echoes-react',
  // react-intl and its formatjs dependencies ship as ESM in v8+
  'react-intl',
  '@formatjs/',
  'intl-messageformat',
  // Jupyterlab
  '@jupyterlab/nbformat',
  // React DnD (react-dnd pattern matches react-dnd-html5-backend too)
  'react-dnd',
  'dnd-core',
  '@react-dnd',
  // React markdown
  'react-markdown',
  'devlop',
  'hast-util-',
  'hastscript',
  'property-information',
  'space-separated-tokens',
  'comma-separated-tokens',
  'unist-util-',
  'vfile',
  'estree-util-is-identifier-name',
  'html-url-attributes',
  'remark-',
  'rehype-',
  'mdast-util-',
  'micromark',
  'micromark-util-',
  'micromark-extension-',
  'ccount',
  'escape-string-regexp',
  'markdown-table',
  'longest-streak',
  'decode-named-character-reference',
  'character-entities',
  'trim-lines',
  'unified',
  'bail',
  'is-plain-obj',
  'trough',
  'web-namespaces',
  'zwitch',
  'html-void-elements',
  'parse5',
  'entities',
  '@ungap/structured-clone',
  '@xyflow/react',
  '@xyflow/system',
  // ESM-only dependencies introduced by msw 2.15.0
  'rettime',
  'until-async',
  // match both top-level and nested (msw/node_modules) locations
  '@open-draft/deferred-promise',
  'msw/node_modules/@open-draft/deferred-promise',
  // React Router 8 ships ESM-only runtime packages that Jest still needs transpiled.
  'react-router',
  '@remix-run/route-pattern',
  'cookie-es',
  // memoize-one v7+ is ESM-only
  'memoize-one',
].join('|');

/*
 * When using jest projects, some config options must be at the global (root) level
 *
 * This is currently badly documented, so the easiest is to run the tests and check warnings
 * (They look like `Validation Warning: Unknown option SuchAndSuch`)
 *
 * If not using jest projects, both configs can be spread into the config
 */
const globalConfig = {
  coverageReporters: ['lcov', 'text'],

  // Better test search in watch mode
  watchPlugins: ['jest-watch-typeahead/filename', 'jest-watch-typeahead/testname'],
};

const projectConfig = {
  cacheDirectory: '<rootDir>/.cache/jest_cache',

  globalSetup: `${__dirname}/GlobalSetup.js`,

  // File extension used by our modules, from most to less used
  moduleFileExtensions: ['tsx', 'ts', 'js', 'mjs', 'json'],

  moduleNameMapper: {
    // Vite URL imports refer to build assets, not modules executed in Jest.
    '\\?url&no-inline$': `${__dirname}/FileStub.js`,
    // Files not needed in tests stubs
    '.+\\.(md|jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': `${__dirname}/FileStub.js`,
    '.+\\.(css|styl|less|sass|scss)$': `${__dirname}/CSSStub.js`,

    // Shared libraries aliases, following token is used in the nx shared-library generator
    // <<shared-libraries-aliases>>
    '^~feature-projects/(.+)': '<rootDir>/libs/feature-projects/src/$1',
    '^~feature-gitar-dashboard/(.+)': '<rootDir>/private/libs/feature-gitar-dashboard/src/$1',
    '^~feature-remediation-dashboard/(.+)':
      '<rootDir>/private/libs/feature-remediation-dashboard/src/$1',
    '^~feature-remex-dashboard/(.+)': '<rootDir>/private/libs/feature-remex-dashboard/src/$1',
    '^~feature-cbom/(.+)': '<rootDir>/private/libs/feature-cbom/src/$1',
    '^~feature-dast/(.+)': '<rootDir>/private/libs/feature-dast/src/$1',
    '^~feature-vortex-dashboard/(.+)': '<rootDir>/private/libs/feature-vortex-dashboard/src/$1',
    '^~feature-compliance-reports/(.+)': '<rootDir>/private/libs/feature-compliance-reports/src/$1',
    '^~feature-hunter-agent/(.+)': '<rootDir>/private/libs/feature-hunter-agent/src/$1',
    '^~feature-reliability-agent/(.+)': '<rootDir>/private/libs/feature-reliability-agent/src/$1',
    '^~feature-remediation-agent/(.+)': '<rootDir>/private/libs/feature-remediation-agent/src/$1',
    '^~feature-quality-gate-history/(.+)': '<rootDir>/libs/feature-quality-gate-history/src/$1',
    '^~feature-dashboards/(.+)': '<rootDir>/libs/feature-dashboards/src/$1',
    '^~feature-onboarding-dashboard/(.+)': '<rootDir>/libs/feature-onboarding-dashboard/src/$1',
    '^~feature-architecture/(.+)': '<rootDir>/private/libs/feature-architecture/src/$1',
    '^~feature-jira/(.+)': '<rootDir>/private/libs/feature-jira/src/$1',
    '^~feature-rules/(.+)': '<rootDir>/libs/feature-rules/src/$1',
    '^~feature-sca/(.+)': '<rootDir>/private/libs/feature-sca/src/$1',
    '^~feature-security-alerts/(.+)': '<rootDir>/private/libs/feature-security-alerts/src/$1',
    '^~private-shared/(.+)': '<rootDir>/private/libs/shared/src/$1',
    '^~shared/(.+)': '<rootDir>/libs/shared/src/$1',

    // Jest is using the wrong d3 built package: https://github.com/facebook/jest/issues/12036
    '^d3-(.*)$': `<rootDir>/node_modules/d3-$1/dist/d3-$1.min.js`,
  },

  snapshotSerializers: ['@emotion/jest/serializer'],
  setupFiles: [],
  testEnvironment: `${__dirname}/jsdom-extended.js`,
  transformIgnorePatterns: [`/node_modules/(?!${esModules})`],

  // Regex defining what is a test file
  testRegex: '/__tests__/.*-(test|it)\\.[jt]sx?$',

  // Ignored folders which we don't want to execute tests from
  testPathIgnorePatterns: [
    '/config/', // This contains some config files for jest and the build
    '/build/', // This is the build folder
    '/node_modules/', // Well node_modules...
    '/scripts/', // This is the scripts folder
  ],

  // Prevent memory usage issues when running all tests locally
  maxWorkers: '50%',
  workerIdleMemoryLimit: '1GB',
  // jsdom issue https://mswjs.io/docs/migrations/1.x-to-2.x/#cannot-find-module-mswnode-jsdom
  testEnvironmentOptions: {
    customExportConditions: [''],
  },

  // Report the 5 slowest tests
  reporters: [
    'default',
    ['jest-slow-test-reporter', { numTests: 5, warnOnSlowerThan: 10000, color: true }],
  ],
};

module.exports = {
  globalConfig,
  projectConfig,
};
