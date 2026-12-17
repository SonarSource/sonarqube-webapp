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

import {
  FilterDropdownCategoryWithItems,
  RatingBadge,
  RatingBadgeRating,
  RatingBadgeSize,
} from '@sonarsource/echoes-react';
import { IntlShape, useIntl } from 'react-intl';
import { QualityGateIndicator } from '~adapters/components/ui/QualityGateIndicator';
import { formatMeasure } from '~adapters/helpers/measures';
import { useLanguagesQuery } from '~shared/queries/languages';
import { QGStatus } from '~shared/types/common';
import { MetricType } from '~shared/types/metrics';
import { CategoryId, ProjectsFacets, ProjectsFiltersQuery } from '../types';
import {
  COVERAGE_VALUES,
  DUPLICATIONS_VALUES,
  GATE_VALUES,
  QUALIFIER_VALUES,
  RATING_VALUES,
  SINGLE_VALUE_CATEGORIES,
  SIZE_VALUES,
} from './constants';
import { buildFacetItems, getRangeLabel } from './utils';

export interface FilterCategoriesProps {
  facets?: ProjectsFacets;
  isLeakView?: boolean;
  isLoading?: boolean;
  isStandardMode?: boolean;
  query: ProjectsFiltersQuery;
  showQualifier?: boolean;
  showScaRating?: boolean;
}

type FormatMessage = IntlShape['formatMessage'];

interface CategoriesContext extends FilterCategoriesProps {
  formatMessage: FormatMessage;
}

const RATING_DOMAIN: Record<string, string> = {
  [CategoryId.Maintainability]: 'Maintainability',
  [CategoryId.Reliability]: 'Reliability',
  [CategoryId.ScaRating]: 'DependencyRisks',
  [CategoryId.Security]: 'Security',
  [CategoryId.SecurityReview]: 'SecurityReview',
};

// Ratings whose option labels differ in Standard Experience mode
const RATINGS_WITH_LEGACY_LABELS = new Set<string>([CategoryId.Security, CategoryId.Reliability]);

const formatPercent = (value: number) => `${value}%`;
const formatShortInteger = (value: number) => formatMeasure(value, MetricType.ShortInteger);

function buildRatingCategory(
  id: CategoryId,
  { facets, formatMessage, isLoading, isStandardMode }: CategoriesContext,
): FilterDropdownCategoryWithItems {
  const property = id.replace('new_', '');
  const labelSuffix = isStandardMode && RATINGS_WITH_LEGACY_LABELS.has(property) ? '.legacy' : '';

  return {
    id,
    isMultiSelect: true,
    label: formatMessage({ id: `metric_domain.${RATING_DOMAIN[property]}` }),
    items: buildFacetItems({
      facets,
      getLabel: (value) =>
        formatMessage({ id: `projects.facets.rating_option.${property}${labelSuffix}.${value}` }),
      getPrefix: (value) => (
        <RatingBadge
          rating={formatMeasure(value, MetricType.Rating) as RatingBadgeRating}
          size={RatingBadgeSize.ExtraSmall}
        />
      ),
      id,
      isLoading,
      values: RATING_VALUES,
    }),
  };
}

function buildRangeCategory(
  id: CategoryId,
  labelId: string,
  values: string[],
  formatBound: (bound: number) => string,
  { facets, formatMessage, isLoading }: CategoriesContext,
): FilterDropdownCategoryWithItems {
  return {
    id,
    isMultiSelect: true,
    label: formatMessage({ id: labelId }),
    items: buildFacetItems({
      facets,
      getLabel: (value) => getRangeLabel(formatMessage, value, formatBound),
      id,
      isLoading,
      values,
    }),
  };
}

function buildGateCategory({
  facets,
  formatMessage,
  isLoading,
}: CategoriesContext): FilterDropdownCategoryWithItems {
  const hasWarnStatus = facets?.[CategoryId.Gate]?.WARN !== undefined;

  return {
    id: CategoryId.Gate,
    isMultiSelect: !SINGLE_VALUE_CATEGORIES.has(CategoryId.Gate),
    label: formatMessage({ id: 'projects.facets.quality_gate' }),
    items: buildFacetItems({
      facets,
      getLabel: (value) => formatMessage({ id: `metric.level.${value}` }),
      getPrefix: (value) => <QualityGateIndicator size="sm" status={value as QGStatus} />,
      id: CategoryId.Gate,
      isLoading,
      values: GATE_VALUES.filter((value) => value !== 'WARN' || hasWarnStatus),
    }),
  };
}

function buildMetricCategories(context: CategoriesContext): FilterDropdownCategoryWithItems[] {
  const { isLeakView, showScaRating } = context;

  const [security, reliability, maintainability, scaRating, securityReview] = isLeakView
    ? [
        CategoryId.NewSecurity,
        CategoryId.NewReliability,
        CategoryId.NewMaintainability,
        CategoryId.NewScaRating,
        CategoryId.NewSecurityReview,
      ]
    : [
        CategoryId.Security,
        CategoryId.Reliability,
        CategoryId.Maintainability,
        CategoryId.ScaRating,
        CategoryId.SecurityReview,
      ];

  const ratingCategories = [
    buildRatingCategory(security, context),
    buildRatingCategory(reliability, context),
    buildRatingCategory(maintainability, context),
    ...(showScaRating ? [buildRatingCategory(scaRating, context)] : []),
    buildRatingCategory(securityReview, context),
  ];

  const rangeCategories = isLeakView
    ? [
        buildRangeCategory(
          CategoryId.NewCoverage,
          'metric_domain.Coverage',
          COVERAGE_VALUES,
          formatPercent,
          context,
        ),
        buildRangeCategory(
          CategoryId.NewDuplications,
          'metric_domain.Duplications',
          DUPLICATIONS_VALUES,
          formatPercent,
          context,
        ),
        buildRangeCategory(
          CategoryId.NewLines,
          'projects.facets.new_ncloc',
          SIZE_VALUES,
          formatShortInteger,
          context,
        ),
      ]
    : [
        buildRangeCategory(
          CategoryId.Coverage,
          'metric_domain.Coverage',
          COVERAGE_VALUES,
          formatPercent,
          context,
        ),
        buildRangeCategory(
          CategoryId.Duplications,
          'metric_domain.Duplications',
          DUPLICATIONS_VALUES,
          formatPercent,
          context,
        ),
        buildRangeCategory(
          CategoryId.Size,
          'metric_domain.Size',
          SIZE_VALUES,
          formatShortInteger,
          context,
        ),
      ];

  return [...ratingCategories, ...rangeCategories];
}

function buildFacetKeysCategory(
  id: CategoryId.Languages | CategoryId.Tags,
  labelId: string,
  getLabel: (value: string) => string,
  { facets, formatMessage, isLoading, query }: CategoriesContext,
): FilterDropdownCategoryWithItems {
  // Selected values must stay visible even when they are no longer part of the facet
  const values = [...new Set([...Object.keys(facets?.[id] ?? {}), ...(query[id] ?? [])])];

  return {
    id,
    isMultiSelect: true,
    isSearchable: true,
    label: formatMessage({ id: labelId }),
    items: buildFacetItems({ facets, getLabel, id, isLoading, values }),
  };
}

function buildQualifierCategory({
  facets,
  formatMessage,
  isLoading,
}: CategoriesContext): FilterDropdownCategoryWithItems {
  return {
    id: CategoryId.Qualifier,
    isMultiSelect: !SINGLE_VALUE_CATEGORIES.has(CategoryId.Qualifier),
    label: formatMessage({ id: 'projects.facets.qualifier' }),
    items: buildFacetItems({
      facets,
      getLabel: (value) => formatMessage({ id: `qualifier.${value}` }),
      id: CategoryId.Qualifier,
      isLoading,
      values: QUALIFIER_VALUES,
    }),
  };
}

export function useFilterCategories(
  props: Readonly<FilterCategoriesProps>,
): FilterDropdownCategoryWithItems[] {
  const { formatMessage } = useIntl();
  const { data: languages } = useLanguagesQuery();

  const context: CategoriesContext = { ...props, formatMessage };

  return [
    buildGateCategory(context),
    ...buildMetricCategories(context),
    buildFacetKeysCategory(
      CategoryId.Languages,
      'projects.facets.languages',
      (value) => languages?.[value]?.name ?? value,
      context,
    ),
    ...(props.showQualifier ? [buildQualifierCategory(context)] : []),
    buildFacetKeysCategory(CategoryId.Tags, 'projects.facets.tags', (value) => value, context),
  ];
}
