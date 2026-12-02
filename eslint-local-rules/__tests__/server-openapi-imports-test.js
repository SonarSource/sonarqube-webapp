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

const fs = require('node:fs');
const path = require('node:path');
const { RuleTester } = require('eslint');
const rules = require('../server-openapi-imports');

jest.mock('node:fs', () => ({
  ...jest.requireActual('node:fs'),
  readFileSync: jest.fn(jest.requireActual('node:fs').readFileSync),
}));

const workspaceRoot = path.resolve(__dirname, '../..');
const publicFile = path.join(workspaceRoot, 'libs/sq-server-commons/src/queries/users.ts');
const privateFile = path.join(workspaceRoot, 'private/libs/sq-server-features/src/api/users.ts');

const communitySpec = {
  servers: [{ url: '/api/v2' }],
  paths: {
    '/users/{id}': { delete: { operationId: 'delete' }, get: { operationId: 'get_1' } },
  },
};
const enterpriseSpec = {
  servers: [{ url: '/api/v2/' }],
  paths: {
    '/users/{userId}': { delete: { operationId: 'delete_3' }, get: { operationId: 'get_1' } },
    '/availability': { get: { operationId: 'getAvailability' } },
  },
};
const files = {
  'libs/sq-server-openapi/specs/community.json': JSON.stringify(communitySpec),
  'private/libs/sq-server-openapi/specs/enterprise.json': JSON.stringify(enterpriseSpec),
  'libs/sq-server-openapi/src/generated/sdk.gen.ts': `
    export const delete3 = (options?: Options) =>
      (options?.client ?? client).delete({ url: '/api/v2/users/{userId}', ...options });
    export const get1 = () => client.get({ url: '/api/v2/users/{userId}' });
    export const getAvailability = unavailableOperation<Options>('getAvailability');
  `,
};

fs.readFileSync.mockImplementation((file, ...args) => {
  const contents = files[path.relative(workspaceRoot, String(file))];
  return contents ?? jest.requireActual('node:fs').readFileSync(file, ...args);
});

const ruleTester = new RuleTester({
  languageOptions: { parser: require('@typescript-eslint/parser') },
});
const errors = [{ messageId: 'serverOpenApiImport' }];

ruleTester.run('no-unavailable-server-api', rules['no-unavailable-server-api'], {
  valid: [
    { filename: privateFile, code: "import { getAvailability } from '~sq-server-openapi';" },
    { filename: publicFile, code: "import { get1 } from '~sq-server-openapi';" },
    { filename: publicFile, code: "import type { getAvailability } from '~sq-server-openapi';" },
    { filename: publicFile, code: "import { type getAvailability } from '~sq-server-openapi';" },
    {
      filename: publicFile,
      code: "import { getAvailability } from '~sq-cloud-openapi/enterprises/api';",
    },
  ],
  invalid: [
    {
      filename: publicFile,
      code: "import { getAvailability as loadAvailability } from '~sq-server-openapi';",
      errors,
    },
    {
      filename: publicFile,
      code: "export { getAvailability } from '~sq-server-openapi';",
      errors,
    },
  ],
});

ruleTester.run('no-inconsistent-server-api-name', rules['no-inconsistent-server-api-name'], {
  valid: [
    { filename: publicFile, code: "import { get1 } from '~sq-server-openapi';" },
    { filename: privateFile, code: "import { getAvailability } from '~sq-server-openapi';" },
    { filename: privateFile, code: "export type { delete3 } from '~sq-server-openapi';" },
  ],
  invalid: [
    { filename: publicFile, code: "import { delete3 } from '~sq-server-openapi';", errors },
    { filename: privateFile, code: "import { delete3 } from '~sq-server-openapi';", errors },
  ],
});
