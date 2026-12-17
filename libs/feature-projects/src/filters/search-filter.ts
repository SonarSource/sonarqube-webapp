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

import { ProjectsSearchConfig } from '~shared/types/projects';
import { RequestData } from '~shared/types/request';
import { RawQuery } from '~shared/types/router';
import { CategoryId, ProjectsFiltersQuery } from '../types';
import { NO_DATA_VALUE, PROJECTS_FIELDS, PROJECTS_PAGE_SIZE } from './constants';
import { parseFiltersQuery } from './query';

const RANGE_CATEGORIES = new Set<string>([
  CategoryId.Coverage,
  CategoryId.Duplications,
  CategoryId.Size,
  CategoryId.NewCoverage,
  CategoryId.NewDuplications,
  CategoryId.NewLines,
]);

const UNBOUNDED = '*';

function convertRange(metric: string, bucket: string): string {
  if (bucket === NO_DATA_VALUE) {
    return `${metric} = ${NO_DATA_VALUE}`;
  }

  const [from, to] = bucket.split('-');
  const conditions = [
    from === UNBOUNDED ? undefined : `${metric} >= ${from}`,
    to === UNBOUNDED ? undefined : `${metric} < ${to}`,
  ];

  return conditions.filter(Boolean).join(' and ');
}

function convertCategory(id: string, metric: string, values: string[]): string {
  if (values.length > 1) {
    return `${metric} IN (${values.join(', ')})`;
  }

  const [value] = values;

  return RANGE_CATEGORIES.has(id) ? convertRange(metric, value) : `${metric} = ${value}`;
}

/**
 * Converts the filters selection into `api/components/search_projects` filter conditions.
 *
 * @param metricByCategory maps each category to the metric (or field) it filters on, as it can
 * differ between products and modes. Categories without a metric are ignored.
 */
export function convertFiltersToSearchConditions(
  query: ProjectsFiltersQuery,
  metricByCategory: Record<string, string | undefined>,
): string[] {
  return Object.entries(query).flatMap(([id, values]) => {
    const metric = metricByCategory[id];

    if (metric === undefined || values === undefined || values.length === 0) {
      return [];
    }

    return [convertCategory(id, metric, values)];
  });
}

function getSearchCondition(
  query: RawQuery,
  metricByProperty: ProjectsSearchConfig['metricByProperty'],
): string | undefined {
  const { search } = query;
  const metric = metricByProperty.search;

  if (typeof search !== 'string' || search === '' || metric === undefined) {
    return undefined;
  }

  return `${metric} = "${search}"`;
}

function getSorting(
  query: RawQuery,
  metricByProperty: ProjectsSearchConfig['metricByProperty'],
): { asc?: boolean; s?: string } {
  const { sort } = query;

  if (typeof sort !== 'string') {
    return {};
  }

  const isDescending = sort.startsWith('-');
  const metric = metricByProperty[isDescending ? sort.substring(1) : sort];

  // Some sorts (e.g. "name") have no metric: the API then sorts by its default, but the
  // direction must still be sent
  return {
    ...(metric === undefined ? {} : { s: metric }),
    ...(isDescending ? { asc: false } : {}),
  };
}

/**
 * Builds the `/api/components/search_projects` request data from the URL query.
 */
export function buildSearchProjectsData({
  config: { facets, metricByProperty, requestData },
  isFavorite,
  query,
}: {
  config: ProjectsSearchConfig;
  isFavorite: boolean;
  query: RawQuery;
}): RequestData {
  const filter = [
    isFavorite ? 'isFavorite' : undefined,
    ...convertFiltersToSearchConditions(parseFiltersQuery(query), metricByProperty),
    getSearchCondition(query, metricByProperty),
  ]
    .filter(Boolean)
    .join(' and ');

  return {
    ps: PROJECTS_PAGE_SIZE,
    f: PROJECTS_FIELDS.join(),
    facets: facets.join(),
    ...requestData,
    ...(filter === '' ? {} : { filter }),
    ...getSorting(query, metricByProperty),
  };
}
