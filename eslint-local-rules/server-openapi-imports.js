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

const { readFileSync } = require('node:fs');
const path = require('node:path');

const workspaceRoot = path.resolve(__dirname, '..');
const communityRoot = 'libs/sq-server-openapi';
const sdkAlias = '~sq-server-openapi';
const httpMethods = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace'];

// Both rules share one lazy index for the lifetime of the lint process.
let operations;

function readWorkspaceFile(file) {
  try {
    return readFileSync(path.join(workspaceRoot, file), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

function endpointKey(method, url) {
  return method + ' ' + url.replace(/\{[^}]+\}/g, '{}');
}

function operationIdsByEndpoint(source) {
  const { paths, servers } = JSON.parse(source);
  const prefix = servers[0].url.replace(/\/+$/, '');
  const ids = new Map();
  for (const [url, item] of Object.entries(paths)) {
    for (const method of httpMethods) {
      if (item[method]) {
        ids.set(endpointKey(method, prefix + url), item[method].operationId);
      }
    }
  }
  return ids;
}

function endpointsWithInconsistentNames() {
  const enterprise = readWorkspaceFile('private/libs/sq-server-openapi/specs/enterprise.json');
  const community = readWorkspaceFile(communityRoot + '/specs/community.json');
  if (!enterprise || !community) {
    return new Set();
  }

  const enterpriseIds = operationIdsByEndpoint(enterprise);
  const communityIds = operationIdsByEndpoint(community);
  return new Set(
    [...communityIds]
      .filter(([endpoint, id]) => enterpriseIds.has(endpoint) && enterpriseIds.get(endpoint) !== id)
      .map(([endpoint]) => endpoint),
  );
}

function getGeneratedEndpoint(ts, initializer) {
  // The generated arrow function calls the client with an object containing a literal URL.
  if (!ts.isArrowFunction(initializer) || !ts.isCallExpression(initializer.body)) {
    return undefined;
  }

  const { expression, arguments: args } = initializer.body;
  if (
    !ts.isPropertyAccessExpression(expression) ||
    !args[0] ||
    !ts.isObjectLiteralExpression(args[0])
  ) {
    return undefined;
  }

  const url = args[0].properties.find(
    (property) => ts.isPropertyAssignment(property) && property.name.getText() === 'url',
  )?.initializer;
  return url && ts.isStringLiteral(url) ? endpointKey(expression.name.text, url.text) : undefined;
}

function indexOperations() {
  const unavailable = new Set();
  const inconsistent = new Set();
  const source = readWorkspaceFile(communityRoot + '/src/generated/sdk.gen.ts');
  if (!source) {
    return { unavailable, inconsistent };
  }

  const inconsistentEndpoints = endpointsWithInconsistentNames();
  const ts = require('typescript');
  const sdk = ts.createSourceFile('sdk.gen.ts', source, ts.ScriptTarget.Latest, true);
  for (const statement of sdk.statements) {
    if (
      !ts.isVariableStatement(statement) ||
      !statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)
    ) {
      continue;
    }

    for (const { name, initializer } of statement.declarationList.declarations) {
      if (!ts.isIdentifier(name) || !initializer) {
        continue;
      }
      if (
        ts.isCallExpression(initializer) &&
        ts.isIdentifier(initializer.expression) &&
        initializer.expression.text === 'unavailableOperation'
      ) {
        unavailable.add(name.text);
      } else if (inconsistentEndpoints.has(getGeneratedEndpoint(ts, initializer))) {
        inconsistent.add(name.text);
      }
    }
  }
  return { unavailable, inconsistent };
}

function createRule(operationSet, message, publicOnly = false) {
  return {
    meta: {
      type: 'problem',
      schema: [],
      messages: { serverOpenApiImport: message },
    },
    create(context) {
      if (publicOnly) {
        const [root] = path.relative(workspaceRoot, context.filename).split(path.sep);
        if (root !== 'apps' && root !== 'libs') {
          return {};
        }
      }

      function checkSpecifiers(node) {
        if (
          node.source?.value !== sdkAlias ||
          node.importKind === 'type' ||
          node.exportKind === 'type'
        ) {
          return;
        }

        for (const specifier of node.specifiers) {
          const isImport = specifier.type === 'ImportSpecifier' && specifier.importKind !== 'type';
          const isReExport =
            specifier.type === 'ExportSpecifier' && specifier.exportKind !== 'type';
          if (!isImport && !isReExport) {
            continue;
          }

          const imported = isImport ? specifier.imported : specifier.local;
          const name = imported.name ?? imported.value;
          operations ??= indexOperations();
          if (operations[operationSet].has(name)) {
            context.report({ node: imported, messageId: 'serverOpenApiImport', data: { name } });
          }
        }
      }

      return { ImportDeclaration: checkSpecifiers, ExportNamedDeclaration: checkSpecifiers };
    },
  };
}

module.exports = {
  'no-unavailable-server-api': createRule(
    'unavailable',
    "Server API '{{name}}' is unavailable in Community Build and should only be used in private code.",
    true,
  ),
  'no-inconsistent-server-api-name': createRule(
    'inconsistent',
    "Server API '{{name}}' has different operation IDs in the Community and Enterprise specs. Use a stable operation ID in both specs before using this API.",
  ),
};
