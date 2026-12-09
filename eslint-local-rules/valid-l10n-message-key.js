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

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const CLOUD_MESSAGES_DIR = path.join(repoRoot, 'private/apps/sq-cloud/src/l10n/messages/');
const SERVER_DEFAULT_DIR = path.join(repoRoot, 'libs/sq-server-commons/src/l10n/default/');
const SHARED_MESSAGES_DIR = path.join(repoRoot, 'libs/shared/src/l10n/messages/');
const PRIVATE_SHARED_MESSAGES_DIR = path.join(repoRoot, 'private/libs/shared/src/l10n/messages/');
const COMMERCIAL_SERVER_CATALOG = path.join(repoRoot, 'private/libs/sq-server-addons/src/l10n.ts');

const catalogs = new Map();

function readCatalog(directory) {
  const files = fs.globSync('*.json', { cwd: directory });
  // The product-local shared.json is loaded before feature catalogs.
  files.sort((left, right) => Number(right === 'shared.json') - Number(left === 'shared.json'));
  return files.flatMap((file) =>
    Object.entries(JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'))).filter(
      ([, message]) => typeof message === 'string',
    ),
  );
}

function getCatalog(name, ...directories) {
  if (!catalogs.has(name)) {
    catalogs.set(name, new Map(directories.flatMap(readCatalog)));
  }
  return catalogs.get(name);
}

function getL10nMessagesMap(platform) {
  const commercial =
    platform === 'private-shared' ||
    (platform === 'server' &&
      process.env.EDITION !== `public` &&
      fs.existsSync(COMMERCIAL_SERVER_CATALOG));

  if (platform === 'server') {
    return getServerCatalog(commercial);
  }
  const cloudMessages = getCatalog(
    'cloud',
    SHARED_MESSAGES_DIR,
    PRIVATE_SHARED_MESSAGES_DIR,
    CLOUD_MESSAGES_DIR,
  );
  if (platform === 'cloud') {
    return cloudMessages;
  }

  const serverMessages = getServerCatalog(commercial);
  const sharedMessages = new Map();
  for (const [key, cloudMessage] of cloudMessages) {
    const serverMessage = serverMessages.get(key);
    if (serverMessage !== undefined) {
      // Shared callers must supply placeholders required by either product.
      sharedMessages.set(key, `${cloudMessage}\n${serverMessage}`);
    }
  }
  return sharedMessages;
}

function getServerCatalog(commercial) {
  if (commercial) {
    return getCatalog(
      'commercial-server',
      SHARED_MESSAGES_DIR,
      PRIVATE_SHARED_MESSAGES_DIR,
      SERVER_DEFAULT_DIR,
    );
  }
  return getCatalog('community-build', SHARED_MESSAGES_DIR, SERVER_DEFAULT_DIR);
}

function localizationCatalogResolvable(platform) {
  if (platform === 'cloud') {
    return fs.existsSync(CLOUD_MESSAGES_DIR);
  }
  if (platform === 'server') {
    return fs.existsSync(SERVER_DEFAULT_DIR);
  }
  return (
    fs.existsSync(CLOUD_MESSAGES_DIR) &&
    fs.existsSync(SERVER_DEFAULT_DIR) &&
    (platform !== 'private-shared' || fs.existsSync(COMMERCIAL_SERVER_CATALOG))
  );
}

function inferPlatformFromFilePath(absoluteFilePath) {
  const rel = path.relative(repoRoot, absoluteFilePath).replaceAll('\\', '/');
  if (rel.startsWith('private/apps/sq-cloud/')) {
    return 'cloud';
  }
  if (
    rel.startsWith('apps/sq-server/') ||
    rel.startsWith('libs/sq-server-commons/') ||
    rel.startsWith('libs/sq-server-addons/') ||
    rel.startsWith('private/libs/sq-server-')
  ) {
    return 'server';
  }
  // Opt migrated features into the intersection. Other private feature folders can
  // contain Cloud-only call sites, even when some components are used by Server.
  if (
    rel.startsWith('private/libs/feature-architecture/') ||
    rel.startsWith('private/libs/feature-cbom/') ||
    (rel.startsWith('private/libs/feature-vortex-dashboard/') &&
      !rel.startsWith('private/libs/feature-vortex-dashboard/src/compass/'))
  ) {
    return 'private-shared';
  }
  if (rel.startsWith('libs/shared/') || rel.startsWith('libs/feature-')) {
    return 'shared';
  }
  return 'cloud';
}

function resolvePlatform(platformOption, filename) {
  if (Object.hasOwn(unknownKeyMessages, platformOption)) {
    return platformOption;
  }
  return inferPlatformFromFilePath(filename);
}

function getStaticStringFromExpression(node) {
  if (node == null) {
    return null;
  }
  if (node.type === 'Literal' && typeof node.value === 'string') {
    return node.value;
  }
  if (
    node.type === 'TemplateLiteral' &&
    node.expressions.length === 0 &&
    node.quasis.length === 1
  ) {
    const quasi = node.quasis[0].value.cooked ?? node.quasis[0].value.raw;
    return quasi ?? null;
  }
  return null;
}

function reportIfUnknown(context, reportNode, key, knownKeys, messageId) {
  if (key === null || key === '') {
    return;
  }
  if (knownKeys.has(key)) {
    return;
  }
  context.report({ node: reportNode, messageId, data: { key } });
}

function isJsxAttribute(attribute, name) {
  return (
    attribute.type === 'JSXAttribute' &&
    attribute.name.type === 'JSXIdentifier' &&
    attribute.name.name === name
  );
}

function jsxAttributeExpression(attribute) {
  const value = attribute?.value;
  return value?.type === 'JSXExpressionContainer' ? value.expression : value;
}

function isNamedProperty(prop, name) {
  if (prop.type !== 'Property' || prop.computed) {
    return false;
  }
  return prop.key.type === 'Identifier'
    ? prop.key.name === name
    : prop.key.type === 'Literal' && prop.key.value === name;
}

function staticPropertyValue(objectExpr, propertyName) {
  return objectExpr.properties.find((prop) => isNamedProperty(prop, propertyName))?.value;
}

function messagePlaceholders(message) {
  const placeholders = new Set();
  parseMessageSequence(message, 0, placeholders);
  return placeholders;
}

function parseMessageSequence(message, start, placeholders) {
  let index = start;
  while (index < message.length) {
    const current = message[index];
    if (current === '}') {
      return index + 1;
    }
    if (current === "'") {
      if (message[index + 1] === "'") {
        index += 2;
        continue;
      }
      if (message[index + 1] === '{' || message[index + 1] === '}' || message[index + 1] === '<') {
        const closingQuote = message.indexOf("'", index + 1);
        index = closingQuote < 0 ? index + 1 : closingQuote + 1;
        continue;
      }
    }
    if (current === '{') {
      const nextIndex = parseMessageArgument(message, index, placeholders);
      index = nextIndex > index ? nextIndex : index + 1;
      continue;
    }
    index += 1;
  }
  return index;
}

function parseMessageArgument(message, start, placeholders) {
  const nameMatch = message.slice(start + 1).match(/^\s*([A-Za-z0-9_.-]+)\s*/);
  if (!nameMatch) {
    return start + 1;
  }

  const name = nameMatch[1];
  placeholders.add(name);
  let index = start + 1 + nameMatch[0].length;
  if (message[index] === '}') {
    return index + 1;
  }
  if (message[index] !== ',') {
    return start + 1;
  }

  index += 1;
  while (/\s/.test(message[index] ?? '')) {
    index += 1;
  }
  const typeStart = index;
  while (index < message.length && message[index] !== ',' && message[index] !== '}') {
    index += 1;
  }
  const type = message.slice(typeStart, index).trim();
  if (message[index] === '}') {
    return index + 1;
  }

  if (!['plural', 'select', 'selectordinal'].includes(type)) {
    const closingBrace = message.indexOf('}', index + 1);
    return closingBrace < 0 ? message.length : closingBrace + 1;
  }

  index += 1;
  while (index < message.length) {
    while (/\s/.test(message[index] ?? '')) {
      index += 1;
    }
    if (message[index] === '}') {
      return index + 1;
    }

    const offsetMatch = message.slice(index).match(/^offset:\s*\d+/);
    if (offsetMatch) {
      index += offsetMatch[0].length;
      continue;
    }

    while (index < message.length && !/[\s{]/.test(message[index])) {
      index += 1;
    }
    while (/\s/.test(message[index] ?? '')) {
      index += 1;
    }
    if (message[index] !== '{') {
      return start + 1;
    }
    index = parseMessageSequence(message, index + 1, placeholders);
  }

  return message.length;
}

function staticObjectKeys(objectExpr) {
  if (!objectExpr || objectExpr.type !== 'ObjectExpression') {
    return null;
  }
  const keys = new Set();
  for (const property of objectExpr.properties) {
    if (property.type === 'SpreadElement' || property.computed) {
      return null;
    }
    if (property.type !== 'Property') {
      return null;
    }
    const key =
      property.key.type === 'Identifier'
        ? property.key.name
        : property.key.type === 'Literal'
          ? String(property.key.value)
          : null;
    if (key === null) {
      return null;
    }
    keys.add(key);
  }
  return keys;
}

function reportMissingMessageValues(
  context,
  reportNode,
  key,
  message,
  valuesExpression,
  ignoredValues,
) {
  if (typeof message !== 'string') {
    return;
  }
  const placeholders = messagePlaceholders(message);
  if (placeholders.size === 0) {
    return;
  }

  const providedValues = staticObjectKeys(valuesExpression);
  if (providedValues === null && valuesExpression != null) {
    // A dynamic values object or spread may provide placeholders that are not visible to this rule.
    return;
  }
  const missing = [...placeholders].filter(
    (placeholder) => !providedValues?.has(placeholder) && !ignoredValues.has(placeholder),
  );
  if (missing.length > 0) {
    context.report({
      node: valuesExpression ?? reportNode,
      messageId: 'missingMessageValues',
      data: { key, placeholders: missing.join(', ') },
    });
  }
}

function isUseIntlCall(node, localName) {
  return (
    node?.type === 'CallExpression' &&
    node.callee.type === 'Identifier' &&
    node.callee.name === localName
  );
}

function isIntlFormatMessage(callee, intlObjectIds, useIntlImportLocalName) {
  return (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'formatMessage' &&
    ((callee.object.type === 'Identifier' && intlObjectIds.has(callee.object.name)) ||
      isUseIntlCall(callee.object, useIntlImportLocalName))
  );
}

const unknownKeyMessages = {
  cloud: 'unknownKeyCloud',
  server: 'unknownKeyServer',
  shared: 'unknownKeyShared',
  'private-shared': 'unknownKeyPrivateShared',
};

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require react-intl message ids to exist in the product l10n catalog and verify statically known ICU placeholders are supplied',
      category: 'Possible Errors',
    },
    schema: [
      {
        type: 'object',
        properties: {
          knownKeys: {
            type: 'array',
            items: { type: 'string' },
          },
          knownMessages: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
          ignoreList: {
            type: 'array',
            items: { type: 'string' },
          },
          ignoreListByMessage: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          platform: {
            type: 'string',
            enum: ['auto', ...Object.keys(unknownKeyMessages)],
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      unknownKeyCloud:
        'Unknown SonarCloud l10n key "{{key}}". Add it to private/apps/sq-cloud/src/l10n/messages/.',
      unknownKeyServer:
        'Unknown SonarQube Server l10n key "{{key}}". Add it to libs/sq-server-commons/src/l10n/default/.',
      unknownKeyShared:
        'Unknown shared l10n key "{{key}}". Add it to both private/apps/sq-cloud/src/l10n/messages/ and libs/sq-server-commons/src/l10n/default/.',
      unknownKeyPrivateShared:
        'Unknown private shared l10n key "{{key}}". Add it to a catalog available in Cloud and commercial Server.',
      missingMessageValues:
        'L10n message "{{key}}" uses placeholders not provided by the values object: {{placeholders}}.',
    },
  },

  create(context) {
    const ruleOptions = context.options[0] ?? {};
    const configuredKeys = ruleOptions.knownKeys;
    const configuredMessages = ruleOptions.knownMessages;
    const globallyIgnoredValues = new Set(
      Array.isArray(ruleOptions.ignoreList) ? ruleOptions.ignoreList : [],
    );
    const ignoredValuesByMessage = ruleOptions.ignoreListByMessage ?? {};
    const hasConfiguredMessages =
      configuredMessages != null &&
      typeof configuredMessages === 'object' &&
      !Array.isArray(configuredMessages);
    const usesExplicitCatalogOverride =
      (Array.isArray(configuredKeys) && configuredKeys.length > 0) || hasConfiguredMessages;
    const platform = resolvePlatform(ruleOptions.platform, context.filename);

    if (!usesExplicitCatalogOverride && !localizationCatalogResolvable(platform)) {
      return {};
    }

    const catalogOverride = hasConfiguredMessages ? configuredMessages : {};
    const knownMessages = usesExplicitCatalogOverride
      ? new Map(Object.entries(catalogOverride))
      : getL10nMessagesMap(platform);
    const knownKeys =
      Array.isArray(configuredKeys) && configuredKeys.length > 0
        ? new Set([...configuredKeys, ...knownMessages.keys()])
        : knownMessages;
    const getIgnoredValues = (key) =>
      new Set([
        ...globallyIgnoredValues,
        ...(Array.isArray(ignoredValuesByMessage[key]) ? ignoredValuesByMessage[key] : []),
      ]);

    function checkMessage(node, key, defaultMessageExpression, valuesExpression) {
      reportIfUnknown(context, node, key, knownKeys, unknownKeyMessages[platform]);
      if (key !== null) {
        reportMissingMessageValues(
          context,
          node,
          key,
          knownMessages.get(key) ?? getStaticStringFromExpression(defaultMessageExpression),
          valuesExpression,
          getIgnoredValues(key),
        );
      }
    }

    let formattedMessageJsxLocalName = null;
    let useIntlImportLocalName = null;
    const intlObjectIds = new Set();
    const formatMessageFnIds = new Set();

    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'react-intl') {
          return;
        }
        for (const spec of node.specifiers) {
          if (spec.type === 'ImportSpecifier' && spec.imported.type === 'Identifier') {
            if (spec.imported.name === 'FormattedMessage') {
              formattedMessageJsxLocalName = spec.local.name;
            }
            if (spec.imported.name === 'useIntl') {
              useIntlImportLocalName = spec.local.name;
            }
          }
        }
      },

      VariableDeclarator(node) {
        if (!isUseIntlCall(node.init, useIntlImportLocalName)) {
          return;
        }
        if (node.id.type === 'Identifier') {
          intlObjectIds.add(node.id.name);
          return;
        }
        if (node.id.type !== 'ObjectPattern') {
          return;
        }
        for (const prop of node.id.properties) {
          if (isNamedProperty(prop, 'formatMessage') && prop.value.type === 'Identifier') {
            formatMessageFnIds.add(prop.value.name);
          }
        }
      },

      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== formattedMessageJsxLocalName) {
          return;
        }
        const defaultMessage = node.attributes.find((attr) =>
          isJsxAttribute(attr, 'defaultMessage'),
        );
        const values = node.attributes.find((attr) => isJsxAttribute(attr, 'values'))?.value;
        for (const attr of node.attributes.filter((attr) => isJsxAttribute(attr, 'id'))) {
          checkMessage(
            attr.value ?? attr,
            getStaticStringFromExpression(jsxAttributeExpression(attr)),
            jsxAttributeExpression(defaultMessage),
            values?.type === 'JSXExpressionContainer' ? values.expression : null,
          );
        }
      },

      CallExpression(node) {
        const { callee } = node;
        const isFormatMessage =
          (callee.type === 'Identifier' && formatMessageFnIds.has(callee.name)) ||
          isIntlFormatMessage(callee, intlObjectIds, useIntlImportLocalName);
        const [firstArg] = node.arguments;
        if (!isFormatMessage || firstArg?.type !== 'ObjectExpression') {
          return;
        }
        checkMessage(
          firstArg,
          getStaticStringFromExpression(staticPropertyValue(firstArg, 'id')),
          staticPropertyValue(firstArg, 'defaultMessage'),
          node.arguments[1] ?? staticPropertyValue(firstArg, 'values'),
        );
      },
    };
  },
};

export default rule;
// Node's CommonJS plugin registry expects require() to return the rule directly.
export { rule as 'module.exports' };
