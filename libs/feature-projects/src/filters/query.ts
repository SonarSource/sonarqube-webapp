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

import { RawQuery } from '~shared/types/router';
import { CATEGORY_IDS, CategoryId, ProjectsFiltersQuery } from '../types';
import {
  COVERAGE_VALUES,
  DUPLICATIONS_VALUES,
  GATE_VALUES,
  QUALIFIER_VALUES,
  RATING_VALUES,
  SINGLE_VALUE_CATEGORIES,
  SIZE_VALUES,
} from './constants';

const VALUE_SEPARATOR = ',';

/**
 * Values accepted for each category. `undefined` means any value is accepted (e.g. languages, tags).
 */
const ALLOWED_VALUES: Record<CategoryId, string[] | undefined> = {
  [CategoryId.Gate]: GATE_VALUES,

  [CategoryId.Security]: RATING_VALUES,
  [CategoryId.Reliability]: RATING_VALUES,
  [CategoryId.Maintainability]: RATING_VALUES,
  [CategoryId.ScaRating]: RATING_VALUES,
  [CategoryId.SecurityReview]: RATING_VALUES,
  [CategoryId.Coverage]: COVERAGE_VALUES,
  [CategoryId.Duplications]: DUPLICATIONS_VALUES,
  [CategoryId.Size]: SIZE_VALUES,

  [CategoryId.NewSecurity]: RATING_VALUES,
  [CategoryId.NewReliability]: RATING_VALUES,
  [CategoryId.NewMaintainability]: RATING_VALUES,
  [CategoryId.NewScaRating]: RATING_VALUES,
  [CategoryId.NewSecurityReview]: RATING_VALUES,
  [CategoryId.NewCoverage]: COVERAGE_VALUES,
  [CategoryId.NewDuplications]: DUPLICATIONS_VALUES,
  [CategoryId.NewLines]: SIZE_VALUES,

  [CategoryId.Languages]: undefined,
  [CategoryId.Tags]: undefined,
  [CategoryId.Qualifier]: QUALIFIER_VALUES,
};

function parseValues(id: CategoryId, rawValue: unknown): string[] | undefined {
  if (typeof rawValue !== 'string' || rawValue === '') {
    return undefined;
  }

  const allowedValues = ALLOWED_VALUES[id];
  const values = rawValue
    .split(VALUE_SEPARATOR)
    .filter((value) => value !== '' && (!allowedValues || allowedValues.includes(value)));

  if (values.length === 0) {
    return undefined;
  }

  // Single value categories only keep the first valid value of the URL
  if (SINGLE_VALUE_CATEGORIES.has(id)) {
    return [values[0]];
  }

  const uniqueValues = new Set(values);

  // Enumerated values are kept in their display order, so that equivalent selections give the same URL
  return allowedValues
    ? allowedValues.filter((value) => uniqueValues.has(value))
    : [...uniqueValues];
}

/**
 * Parses the URL query into the filters selection. Unknown or invalid values are dropped.
 */
export function parseFiltersQuery(rawQuery: RawQuery): ProjectsFiltersQuery {
  const query: ProjectsFiltersQuery = {};

  CATEGORY_IDS.forEach((id) => {
    const values = parseValues(id, rawQuery[id]);

    if (values) {
      query[id] = values;
    }
  });

  return query;
}

/**
 * Turns (a partial) filters selection into URL query parameters.
 * Empty categories are set to `undefined`, so that they get removed from the URL when merged into it.
 */
export function serializeFiltersQuery(
  query: ProjectsFiltersQuery,
): Partial<Record<CategoryId, string | undefined>> {
  return Object.fromEntries(
    Object.entries(query).map(([id, values]) => [
      id,
      values && values.length > 0 ? values.join(VALUE_SEPARATOR) : undefined,
    ]),
  );
}
