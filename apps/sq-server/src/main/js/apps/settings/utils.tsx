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

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { sortBy } from 'lodash';
import { Path } from 'react-router';
import { InputSizeKeys } from '~design-system';
import { isDefined } from '~shared/helpers/types';
import {
  ExtendedSettingDefinition,
  SettingDefinition,
  SettingType,
  SettingValue,
} from '~shared/types/settings';
import { hasMessage } from '~sq-server-commons/helpers/l10n';
import { getGlobalSettingsUrl, getProjectSettingsUrl } from '~sq-server-commons/helpers/urls';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { DefinitionV2, Setting, SettingWithCategory } from '~sq-server-commons/types/settings';
import { Component } from '~sq-server-commons/types/types';

export const DEFAULT_CATEGORY = 'general';

export type DefaultSpecializedInputProps = DefaultInputProps & {
  autoComplete?: string;
  className?: string;
  index?: number;
  isDefault: boolean;
  name: string;
  type?: string;
};

export interface DefaultInputProps {
  ariaDescribedBy?: string;
  autoFocus?: boolean;
  disabledReason?: string;
  hasValueChanged?: boolean;
  id?: string;
  isDisabled?: boolean;
  isEditing?: boolean;
  isInvalid?: boolean;
  onCancel?: () => void;
  onChange: (value: any) => void;
  onEditing?: () => void;
  onSave?: () => void;
  setting: Setting;
  size?: InputSizeKeys;
  value: any;
}

export function getPropertyName(definition: SettingDefinition | DefinitionV2) {
  const key = `property.${definition.key}.name`;

  if (hasMessage(key)) {
    return getIntl().formatMessage({ id: key });
  }

  return definition.name ?? definition.key;
}

export function getPropertyDescription(definition: SettingDefinition | DefinitionV2) {
  const key = `property.${definition.key}.description`;
  return hasMessage(key) ? getIntl().formatMessage({ id: key }) : definition.description;
}

export function getCategoryName(category: string) {
  const key = `property.category.${category}`;
  return hasMessage(key) ? getIntl().formatMessage({ id: key }) : category;
}

export function getSubCategoryName(category: string, subCategory: string) {
  const key = `property.category.${category}.${subCategory}`;
  return hasMessage(key) ? getIntl().formatMessage({ id: key }) : getCategoryName(subCategory);
}

export function getSubCategoryDescription(category: string, subCategory: string) {
  const key = `property.category.${category}.${subCategory}.description`;
  return hasMessage(key) ? getIntl().formatMessage({ id: key }) : null;
}

export function getUniqueName(definition: SettingDefinition, index?: string) {
  const indexSuffix = index ? `[${index}]` : '';
  return `settings[${definition.key}]${indexSuffix}`;
}

export function getSettingValue(definition: SettingDefinition, settingValue?: SettingValue) {
  const { fieldValues, value, values } = settingValue || {};
  if (definition.type === SettingType.PROPERTY_SET) {
    return fieldValues;
  } else if (isCategoryDefinition(definition) && definition.multiValues) {
    return values;
  } else if (definition.type === SettingType.FORMATTED_TEXT) {
    return values ? values[0] : undefined;
  }

  return value;
}

export function combineDefinitionAndSettingValue(
  definition: ExtendedSettingDefinition,
  value?: SettingValue | null,
): SettingWithCategory {
  const hasValue = isDefined(value) && value.inherited !== true;

  return {
    key: definition.key,
    hasValue,
    ...value,
    definition,
  };
}

export function getDefaultCategory(categories: string[]) {
  if (categories.includes(DEFAULT_CATEGORY)) {
    return DEFAULT_CATEGORY;
  }

  const sortedCategories = sortBy(categories, (category) =>
    getCategoryName(category).toLowerCase(),
  );

  return sortedCategories[0];
}

export function isEmptyValue(definition: SettingDefinition, value: any) {
  if (value == null) {
    return true;
  } else if (definition.type === 'BOOLEAN') {
    return false;
  }

  return value.length === 0;
}

const BITBUCKET_WORKSPACES_KEY = 'sonar.auth.bitbucket.workspaces';

// A Bitbucket workspace slug only contains lowercase letters, digits, `-` and `_`
const BITBUCKET_WORKSPACE_SLUG_REGEX = /^[a-z0-9_-]+$/;

export function isBitbucketWorkspaceSlug(workspace: string) {
  return BITBUCKET_WORKSPACE_SLUG_REGEX.test(workspace);
}

/**
 * Returns the first new value of the Bitbucket workspaces setting that cannot be a workspace slug.
 * Values that are already stored are ignored so that existing configurations, which may still use
 * workspace display names, can be edited without being forced to migrate right away.
 * Blank entries are ignored too, as they are placeholders that are not saved.
 */
export function findInvalidBitbucketWorkspace(
  definition: SettingDefinition,
  value: unknown,
  storedValues: string[] = [],
) {
  if (definition.key !== BITBUCKET_WORKSPACES_KEY || !Array.isArray(value)) {
    return undefined;
  }

  return (value as string[]).find(
    (workspace) =>
      workspace !== '' && !storedValues.includes(workspace) && !isBitbucketWorkspaceSlug(workspace),
  );
}

export function isURLKind(definition: SettingDefinition) {
  return [
    'sonar.core.serverBaseURL',
    'sonar.auth.github.apiUrl',
    'sonar.auth.github.webUrl',
    'sonar.auth.gitlab.url',
    'sonar.lf.gravatarServerUrl',
    'sonar.lf.logoUrl',
    'sonar.auth.saml.loginUrl',
  ].includes(definition.key);
}

export function isSecuredDefinition(item: SettingDefinition | DefinitionV2): boolean {
  return 'secured' in item ? item.secured : item.key.endsWith('.secured');
}

export function isCategoryDefinition(item: SettingDefinition): item is ExtendedSettingDefinition {
  return Boolean((item as any).fields);
}

export function getEmptyValue(item: SettingDefinition | ExtendedSettingDefinition): any {
  if (isCategoryDefinition(item)) {
    if (item.type === SettingType.PROPERTY_SET) {
      const value: Record<string, string> = {};
      item.fields.forEach((field) => (value[field.key] = getEmptyValue(field)));
      return [value];
    }

    if (item.multiValues) {
      return [getEmptyValue({ ...item, multiValues: false })];
    }
  }

  if (item.type === 'BOOLEAN' || item.type === 'SINGLE_SELECT_LIST') {
    return null;
  }

  return '';
}

export function isDefaultOrInherited(setting?: Pick<SettingValue, 'inherited'>) {
  return Boolean(setting?.inherited);
}

export function getDefaultValue(setting: Setting) {
  const { definition, parentFieldValues, parentValue, parentValues } = setting;

  if (definition.type === 'PASSWORD') {
    return getIntl().formatMessage({ id: 'settings.default.password' });
  }

  if (definition.type === 'BOOLEAN' && Boolean(parentValue)) {
    const isTrue = parentValue === 'true';
    return isTrue
      ? getIntl().formatMessage({ id: 'settings.boolean.true' })
      : getIntl().formatMessage({ id: 'settings.boolean.false' });
  }

  if (
    isCategoryDefinition(definition) &&
    definition.multiValues &&
    parentValues &&
    parentValues.length > 0
  ) {
    return parentValues.join(', ');
  }

  if (
    definition.type === SettingType.PROPERTY_SET &&
    parentFieldValues &&
    parentFieldValues.length > 0
  ) {
    return getIntl().formatMessage({ id: 'settings.default.complex_value' });
  }

  if (parentValue == null) {
    return isCategoryDefinition(definition) && definition.defaultValue
      ? definition.defaultValue
      : getIntl().formatMessage({ id: 'settings.default.no_value' });
  }

  return parentValue;
}

export function isRealSettingKey(key: string) {
  return ![
    'sonar.new_code_period',
    `sonar.almintegration.${AlmKeys.Azure}`,
    `sonar.almintegration.${AlmKeys.BitbucketServer}`,
    `sonar.almintegration.${AlmKeys.GitHub}`,
    `sonar.almintegration.${AlmKeys.GitLab}`,
  ].includes(key);
}

export function buildSettingLink(
  definition: ExtendedSettingDefinition,
  component?: Component,
): Partial<Path> {
  const { category, key } = definition;

  if (component !== undefined) {
    return {
      ...getProjectSettingsUrl(component.key, category),
      hash: `#${escape(key)}`,
    };
  }

  const query: Record<string, string> = {};

  if (key.startsWith('sonar.auth.gitlab')) {
    query.tab = 'gitlab';
  } else if (key.startsWith('sonar.auth.github')) {
    query.tab = 'github';
  } else if (key.startsWith('sonar.auth.bitbucket')) {
    query.tab = 'bitbucket';
  } else if (key.startsWith('sonar.almintegration')) {
    query.alm = key.split('.').pop() || '';
  }

  return {
    // Left hand nav menu item categories are lowercased before
    // added to params. Mirror that behavior here.
    ...getGlobalSettingsUrl(category.toLocaleLowerCase(), query),
    hash: `#${escape(key.toLocaleLowerCase())}`,
  };
}
