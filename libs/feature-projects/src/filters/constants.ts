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

import { ComponentQualifier } from '~shared/types/component';
import { CategoryId } from '../types';

/**
 * Categories that accept a single value at a time, both in the filters dropdown and in the URL.
 */
export const SINGLE_VALUE_CATEGORIES: ReadonlySet<CategoryId> = new Set([
  CategoryId.Gate,
  CategoryId.Qualifier,
]);

export const RATING_VALUES = ['1', '2', '3', '4', '5'];

export const NO_DATA_VALUE = 'NO_DATA';

// The following values are the keys of the buckets returned by the backend for the related facets
export const COVERAGE_VALUES = [
  '80.0-*',
  '70.0-80.0',
  '50.0-70.0',
  '30.0-50.0',
  '*-30.0',
  NO_DATA_VALUE,
];

export const DUPLICATIONS_VALUES = [
  '*-3.0',
  '3.0-5.0',
  '5.0-10.0',
  '10.0-20.0',
  '20.0-*',
  NO_DATA_VALUE,
];

export const SIZE_VALUES = [
  '*-1000.0',
  '1000.0-10000.0',
  '10000.0-100000.0',
  '100000.0-500000.0',
  '500000.0-*',
];

export const GATE_VALUES = ['OK', 'WARN', 'ERROR'];

export const QUALIFIER_VALUES: string[] = [
  ComponentQualifier.Project,
  ComponentQualifier.Application,
];

export const PROJECTS_PAGE_SIZE = 50;

export const PROJECTS_FIELDS = ['analysisDate', 'leakPeriodDate'];

export const PROJECTS_VIEWS = [
  { label: 'projects.view.overall', value: 'overall' },
  { label: 'projects.view.new_code', value: 'leak' },
];

export const MIN_SEARCH_QUERY_LENGTH = 2;
