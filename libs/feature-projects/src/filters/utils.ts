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

import { FilterDropdownOption } from '@sonarsource/echoes-react';
import { ReactNode } from 'react';
import { IntlShape } from 'react-intl';
import { CategoryId, ProjectsFacets, ProjectsFiltersQuery } from '../types';
import { NO_DATA_VALUE } from './constants';

const UNBOUNDED = '*';

export function buildFacetItems({
  facets,
  getLabel,
  getPrefix,
  id,
  isLoading,
  values,
}: {
  facets?: ProjectsFacets;
  getLabel: (value: string) => string;
  getPrefix?: (value: string) => ReactNode;
  id: CategoryId;
  isLoading?: boolean;
  values: string[];
}): FilterDropdownOption[] | undefined {
  if (isLoading) {
    return undefined;
  }

  return values.map((value) => {
    const count = facets?.[id]?.[value] ?? 0;

    return {
      label: getLabel(value),
      suffix: count.toString(),
      value,
      ...(getPrefix ? { prefix: getPrefix(value) } : {}),
    };
  });
}

/**
 * Turns a backend range bucket key (e.g. "*-30.0", "30.0-50.0", "80.0-*" or "NO_DATA") into a label.
 */
export function getRangeLabel(
  formatMessage: IntlShape['formatMessage'],
  value: string,
  formatBound: (bound: number) => string,
): string {
  if (value === NO_DATA_VALUE) {
    return formatMessage({ id: 'projects.filters.no_data' });
  }

  const [from, to] = value.split('-');

  if (from === UNBOUNDED) {
    return formatMessage(
      { id: 'projects.filters.range.less_than_x' },
      { value: formatBound(Number(to)) },
    );
  }

  if (to === UNBOUNDED) {
    return formatMessage(
      { id: 'projects.filters.range.at_least_x' },
      { value: formatBound(Number(from)) },
    );
  }

  return formatMessage(
    { id: 'projects.filters.range.between_x_y' },
    { from: formatBound(Number(from)), to: formatBound(Number(to)) },
  );
}

export function getFilterCount(query: ProjectsFiltersQuery): number {
  return Object.values(query).reduce((count, values) => count + (values?.length ?? 0), 0);
}

/**
 * Splits a sort query parameter (e.g. "-analysis_date") into its property and direction.
 */
export function parseSort(sort: string): { sortDesc: boolean; sortValue: string } {
  const sortDesc = sort.startsWith('-');

  return { sortDesc, sortValue: sortDesc ? sort.substring(1) : sort };
}
