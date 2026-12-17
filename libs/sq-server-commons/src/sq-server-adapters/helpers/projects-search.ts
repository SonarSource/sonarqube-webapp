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

import { MetricKey } from '~shared/types/metrics';
import { ProjectsSearchConfig } from '~shared/types/projects';
import { useAvailableFeatures } from '../../context/available-features/withAvailableFeatures';
import {
  defineFacets,
  propertyToMetricMap,
  propertyToMetricMapLegacy,
} from '../../helpers/projects';
import { useStandardExperienceModeQuery } from '../../queries/mode';
import { Feature } from '../../types/features';

const SORT_OPTIONS = [
  'name',
  'analysis_date',
  'creation_date',
  'reliability',
  'security',
  'security_review',
  'maintainability',
  MetricKey.coverage,
  'duplications',
  'size',
];

const LEAK_SORT_OPTIONS = [
  'name',
  'analysis_date',
  'creation_date',
  'new_reliability',
  'new_security',
  'new_security_review',
  'new_maintainability',
  MetricKey.new_coverage,
  'new_duplications',
  'new_ncloc',
];

export function useProjectsSearchConfig({
  isLeakView,
}: Readonly<{ isLeakView: boolean }>): ProjectsSearchConfig {
  const { data: isStandardMode = false } = useStandardExperienceModeQuery();
  const { hasFeature } = useAvailableFeatures();

  return {
    facets: defineFacets(
      { view: isLeakView ? 'leak' : undefined },
      isStandardMode,
      hasFeature(Feature.Sca),
    ),
    metricByProperty: isStandardMode ? propertyToMetricMapLegacy : propertyToMetricMap,
    sortOptions: isLeakView ? LEAK_SORT_OPTIONS : SORT_OPTIONS,
  };
}
