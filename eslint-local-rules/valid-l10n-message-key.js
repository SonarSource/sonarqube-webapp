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

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const CLOUD_MESSAGES_DIR = path.join(repoRoot, 'private/apps/sq-cloud/src/l10n/messages/');
const SERVER_DEFAULT_DIR = path.join(repoRoot, 'libs/sq-server-commons/src/l10n/default/');

/** @type {ReadonlySet<string> | undefined} */
let memoizedCloudKeys;
/** @type {ReadonlySet<string> | undefined} */
let memoizedServerKeys;
/** @type {ReadonlyMap<string, string> | undefined} */
let memoizedCloudMessages;
/** @type {ReadonlyMap<string, string> | undefined} */
let memoizedServerMessages;

function readL10nKeys(directory) {
  const keys = new Set();
  if (fs.existsSync(directory)) {
    for (const file of fs.readdirSync(directory).filter((name) => name.endsWith('.json'))) {
      const messages = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
      for (const key of Object.keys(messages)) {
        keys.add(key);
      }
    }
  }
  return keys;
}

function getCloudL10nKeysSet() {
  memoizedCloudKeys ??= readL10nKeys(CLOUD_MESSAGES_DIR);
  return memoizedCloudKeys;
}

function getCloudL10nMessagesMap() {
  if (memoizedCloudMessages !== undefined) {
    return memoizedCloudMessages;
  }
  const messages = new Map();
  if (fs.existsSync(CLOUD_MESSAGES_DIR)) {
    for (const file of fs
      .readdirSync(CLOUD_MESSAGES_DIR)
      .filter((name) => name.endsWith('.json'))) {
      const catalog = JSON.parse(fs.readFileSync(path.join(CLOUD_MESSAGES_DIR, file), 'utf8'));
      for (const [key, message] of Object.entries(catalog)) {
        if (typeof message === 'string') {
          messages.set(key, message);
        }
      }
    }
  }
  memoizedCloudMessages = messages;
  return memoizedCloudMessages;
}

function getServerL10nMessagesMap() {
  if (memoizedServerMessages !== undefined) {
    return memoizedServerMessages;
  }
  const messages = new Map();
  if (fs.existsSync(SERVER_DEFAULT_DIR)) {
    for (const file of fs
      .readdirSync(SERVER_DEFAULT_DIR)
      .filter((name) => name.endsWith('.json'))) {
      const catalog = JSON.parse(fs.readFileSync(path.join(SERVER_DEFAULT_DIR, file), 'utf8'));
      for (const [key, message] of Object.entries(catalog)) {
        if (typeof message === 'string') {
          messages.set(key, message);
        }
      }
    }
  }
  memoizedServerMessages = messages;
  return memoizedServerMessages;
}

function getL10nMessagesMap(platform) {
  if (platform === 'cloud') {
    return getCloudL10nMessagesMap();
  }
  if (platform === 'server') {
    return getServerL10nMessagesMap();
  }

  const cloudMessages = getCloudL10nMessagesMap();
  const serverMessages = getServerL10nMessagesMap();
  const sharedMessages = new Map();
  for (const [key, cloudMessage] of cloudMessages) {
    const serverMessage = serverMessages.get(key);
    if (serverMessage !== undefined) {
      // Requiring values for placeholders in either edition keeps shared call sites valid in both.
      sharedMessages.set(key, `${cloudMessage}\n${serverMessage}`);
    }
  }
  return sharedMessages;
}

function getServerL10nKeysSet() {
  memoizedServerKeys ??= readL10nKeys(SERVER_DEFAULT_DIR);
  return memoizedServerKeys;
}

function localizationCatalogResolvable(platform) {
  if (platform === 'cloud') {
    return fs.existsSync(CLOUD_MESSAGES_DIR);
  }
  if (platform === 'server') {
    return fs.existsSync(SERVER_DEFAULT_DIR);
  }
  return fs.existsSync(CLOUD_MESSAGES_DIR) && fs.existsSync(SERVER_DEFAULT_DIR);
}

function inferPlatformFromFilePath(absoluteFilePath) {
  const rel = path.relative(repoRoot, absoluteFilePath).replace(/\\/g, '/');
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
  if (rel.startsWith('private/libs/')) {
    return 'cloud';
  }
  if (rel.startsWith('libs/shared/') || rel.startsWith('libs/feature-')) {
    return 'shared';
  }
  return 'cloud';
}

function getKnownL10nKeysSet(platform) {
  if (platform === 'cloud') {
    return getCloudL10nKeysSet();
  }
  if (platform === 'server') {
    return getServerL10nKeysSet();
  }
  const cloudKeys = getCloudL10nKeysSet();
  const serverKeys = getServerL10nKeysSet();
  const intersection = new Set();
  for (const key of cloudKeys) {
    if (serverKeys.has(key)) {
      intersection.add(key);
    }
  }
  return intersection;
}

function resolvePlatform(platformOption, filename) {
  if (platformOption === 'cloud' || platformOption === 'server' || platformOption === 'shared') {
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

function staticIdFromMessageDescriptor(objectExpr) {
  if (!objectExpr || objectExpr.type !== 'ObjectExpression') {
    return null;
  }
  let idValueExpression = null;
  for (const prop of objectExpr.properties) {
    if (prop.type !== 'Property' || prop.computed) {
      continue;
    }
    const keyName =
      prop.key.type === 'Identifier'
        ? prop.key.name
        : prop.key.type === 'Literal' && typeof prop.key.value === 'string'
          ? prop.key.value
          : null;
    if (keyName === 'id') {
      idValueExpression = prop.value;
      break;
    }
  }
  return idValueExpression ? getStaticStringFromExpression(idValueExpression) : null;
}

function staticPropertyValue(objectExpr, propertyName) {
  if (!objectExpr || objectExpr.type !== 'ObjectExpression') {
    return null;
  }
  for (const prop of objectExpr.properties) {
    if (prop.type !== 'Property' || prop.computed) {
      continue;
    }
    const keyName =
      prop.key.type === 'Identifier'
        ? prop.key.name
        : prop.key.type === 'Literal' && typeof prop.key.value === 'string'
          ? prop.key.value
          : null;
    if (keyName === propertyName) {
      return prop.value;
    }
  }
  return null;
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

module.exports = {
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
            enum: ['auto', 'cloud', 'server', 'shared'],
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

    const knownMessages = hasConfiguredMessages
      ? new Map(Object.entries(configuredMessages))
      : usesExplicitCatalogOverride
        ? new Map()
        : getL10nMessagesMap(platform);
    const knownKeys = usesExplicitCatalogOverride
      ? new Set([...(Array.isArray(configuredKeys) ? configuredKeys : []), ...knownMessages.keys()])
      : getKnownL10nKeysSet(platform);
    const getIgnoredValues = (key) =>
      new Set([
        ...globallyIgnoredValues,
        ...(Array.isArray(ignoredValuesByMessage[key]) ? ignoredValuesByMessage[key] : []),
      ]);
    const messageId =
      platform === 'server'
        ? 'unknownKeyServer'
        : platform === 'shared'
          ? 'unknownKeyShared'
          : 'unknownKeyCloud';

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
        if (!useIntlImportLocalName) {
          return;
        }
        const { init } = node;
        if (
          !init ||
          init.type !== 'CallExpression' ||
          init.callee.type !== 'Identifier' ||
          init.callee.name !== useIntlImportLocalName
        ) {
          return;
        }
        if (node.id.type === 'Identifier') {
          intlObjectIds.add(node.id.name);
          return;
        }
        if (node.id.type === 'ObjectPattern') {
          for (const prop of node.id.properties) {
            if (prop.type === 'Property' && !prop.computed) {
              const keyName =
                prop.key.type === 'Identifier'
                  ? prop.key.name
                  : prop.key.type === 'Literal' && typeof prop.key.value === 'string'
                    ? prop.key.value
                    : null;
              if (keyName === 'formatMessage' && prop.value.type === 'Identifier') {
                formatMessageFnIds.add(prop.value.name);
              }
            }
          }
        }
      },

      JSXOpeningElement(node) {
        if (!formattedMessageJsxLocalName) {
          return;
        }
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== formattedMessageJsxLocalName) {
          return;
        }
        for (const attr of node.attributes) {
          if (
            attr.type === 'JSXAttribute' &&
            attr.name.type === 'JSXIdentifier' &&
            attr.name.name === 'id'
          ) {
            let staticId = null;
            if (attr.value == null) {
              staticId = null;
            } else if (attr.value.type === 'Literal' && typeof attr.value.value === 'string') {
              staticId = attr.value.value;
            } else if (attr.value.type === 'JSXExpressionContainer') {
              staticId = getStaticStringFromExpression(attr.value.expression);
            }
            reportIfUnknown(context, attr.value ?? attr, staticId, knownKeys, messageId);
            const defaultMessageAttr = node.attributes.find(
              (candidate) =>
                candidate.type === 'JSXAttribute' &&
                candidate.name.type === 'JSXIdentifier' &&
                candidate.name.name === 'defaultMessage',
            );
            const defaultMessage =
              defaultMessageAttr?.value?.type === 'Literal'
                ? defaultMessageAttr.value.value
                : defaultMessageAttr?.value?.type === 'JSXExpressionContainer'
                  ? getStaticStringFromExpression(defaultMessageAttr.value.expression)
                  : null;
            const valuesAttr = node.attributes.find(
              (candidate) =>
                candidate.type === 'JSXAttribute' &&
                candidate.name.type === 'JSXIdentifier' &&
                candidate.name.name === 'values',
            );
            const valuesExpression =
              valuesAttr?.value?.type === 'JSXExpressionContainer'
                ? valuesAttr.value.expression
                : null;
            if (staticId !== null) {
              reportMissingMessageValues(
                context,
                attr.value ?? attr,
                staticId,
                knownMessages.get(staticId) ?? defaultMessage,
                valuesExpression,
                getIgnoredValues(staticId),
              );
            }
          }
        }
      },

      CallExpression(node) {
        const { callee } = node;
        let isFormatMessage = false;
        if (
          callee.type === 'MemberExpression' &&
          !callee.computed &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'formatMessage'
        ) {
          if (callee.object.type === 'Identifier' && intlObjectIds.has(callee.object.name)) {
            isFormatMessage = true;
          } else if (
            callee.object.type === 'CallExpression' &&
            useIntlImportLocalName &&
            callee.object.callee.type === 'Identifier' &&
            callee.object.callee.name === useIntlImportLocalName
          ) {
            isFormatMessage = true;
          }
        } else if (callee.type === 'Identifier' && formatMessageFnIds.has(callee.name)) {
          isFormatMessage = true;
        }
        if (!isFormatMessage) {
          return;
        }
        const firstArg = node.arguments[0];
        if (!firstArg || firstArg.type !== 'ObjectExpression') {
          return;
        }
        const staticId = staticIdFromMessageDescriptor(firstArg);
        reportIfUnknown(context, firstArg, staticId, knownKeys, messageId);
        if (staticId !== null) {
          const defaultMessage = getStaticStringFromExpression(
            staticPropertyValue(firstArg, 'defaultMessage'),
          );
          const valuesExpression = node.arguments[1] ?? staticPropertyValue(firstArg, 'values');
          reportMissingMessageValues(
            context,
            firstArg,
            staticId,
            knownMessages.get(staticId) ?? defaultMessage,
            valuesExpression,
            getIgnoredValues(staticId),
          );
        }
      },
    };
  },
};
