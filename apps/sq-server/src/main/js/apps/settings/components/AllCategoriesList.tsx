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

import { useIntl } from 'react-intl';
import { sortBy } from 'lodash';
import * as React from 'react';
import { SubnavigationGroup, SubnavigationItem } from '~design-system';
import { useRouter } from '~shared/components/hoc/withRouter';
import { EntitlementCheckFeatureKey } from '~shared/types/billing';
import { addons } from '~sq-server-addons/index';
import withAvailableFeatures, {
  WithAvailableFeaturesProps,
} from '~sq-server-commons/context/available-features/withAvailableFeatures';

import { getGlobalSettingsUrl, getProjectSettingsUrl } from '~sq-server-commons/helpers/urls';
import { Feature } from '~sq-server-commons/types/features';
import { Component } from '~sq-server-commons/types/types';
import { ADVANCED_SECURITY_CATEGORY, AI_CODE_FIX_CATEGORY, CATEGORY_OVERRIDES } from '../constants';
import { getCategoryName } from '../utils';
import { ADDITIONAL_CATEGORIES } from './AdditionalCategories';

export interface CategoriesListProps extends WithAvailableFeaturesProps {
  categories: string[];
  component?: Component;
  defaultCategory: string;
  selectedCategory: string;
}

function AllCategoriesList(props: Readonly<CategoriesListProps>) {
  const { formatMessage } = useIntl();

  const { categories, component, defaultCategory, selectedCategory } = props;

  const { push } = useRouter();
  const { data: isScaAvailable = false } = addons.entitlements.useEntitlementCheckQuery(
    { featureKey: EntitlementCheckFeatureKey.AdvancedSecurity },
    { select: (data) => data.entitled },
  );

  const openCategory = React.useCallback(
    (category: string | undefined) => {
      const url = component
        ? getProjectSettingsUrl(component.key, category)
        : getGlobalSettingsUrl(category);

      push(url);
    },
    [component, push],
  );

  const categoriesWithName = categories
    .filter((key) => CATEGORY_OVERRIDES[key.toLowerCase()] === undefined)
    .filter(
      (key) =>
        (key.toLowerCase() === ADVANCED_SECURITY_CATEGORY && isScaAvailable) ||
        key.toLowerCase() !== ADVANCED_SECURITY_CATEGORY,
    )
    .map((key) => ({
      key,
      name: getCategoryName(key),
    }))
    .concat(
      ADDITIONAL_CATEGORIES.filter((c) => {
        const availableForCurrentMenu = component
          ? // Project settings
            c.availableForProject
          : // Global settings
            c.availableGlobally;

        return (
          c.displayTab &&
          availableForCurrentMenu &&
          (props.hasFeature(Feature.BranchSupport) || !c.requiresBranchSupport) &&
          (props.hasFeature(Feature.FixSuggestions) ||
            props.hasFeature(Feature.FixSuggestionsMarketing) ||
            c.key !== AI_CODE_FIX_CATEGORY) &&
          (c.requiresFeatures === undefined || c.requiresFeatures.every(props.hasFeature)) &&
          (c.requiresOneOfFeatures === undefined || c.requiresOneOfFeatures.some(props.hasFeature))
        );
      }),
    );

  const sortedCategories = sortBy(categoriesWithName, (category) => category.name.toLowerCase());

  return (
    <SubnavigationGroup
      aria-label={formatMessage({ id: 'settings.page' })}
      as="nav"
      className="sw:box-border it__subnavigation_menu"
    >
      {sortedCategories.map((c) => {
        const category = c.key !== defaultCategory ? c.key.toLowerCase() : undefined;
        const isActive = c.key.toLowerCase() === selectedCategory.toLowerCase();
        return (
          <SubnavigationItem
            active={isActive}
            ariaCurrent={isActive}
            key={c.key}
            onClick={() => {
              openCategory(category);
            }}
          >
            {c.name}
          </SubnavigationItem>
        );
      })}
    </SubnavigationGroup>
  );
}

export default withAvailableFeatures(AllCategoriesList);
