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

import { IssueResolutionStatistic, ScaResolutionStatistic } from '~shared/types/dashboard-history';
import { MetricKey } from '~shared/types/metrics';
import { DashboardMetricType, type MeasureFilters } from '../common';

/** Active V1 metric keys — excludes retired security-hotspot and security-review-rating keys. */
export type DashboardMetricKeyV1 = Exclude<
  MetricKey,
  `${string}security_hotspots${string}` | `${string}security_review_rating${string}`
>;

/** Active V1 rich metric keys — excludes retired `hotspotCount`. */
export const RichMetricKeyV1 = {
  Issues: 'issueCount',
  Lines: 'lineCount',
  Projects: 'projectCount',
} as const;

export type RichMetricKeyV1 = (typeof RichMetricKeyV1)[keyof typeof RichMetricKeyV1];

type RawMetricV1 = {
  metricKey: DashboardMetricKeyV1;
  type: DashboardMetricType.Raw;
};

type RichMetricV1 = {
  measureFilters?: MeasureFilters;
  metricKey: RichMetricKeyV1;
  type: DashboardMetricType.Rich;
};

type IssueResolutionMetricV1 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities' | 'impactSoftwareQuality'>;
  statistic: IssueResolutionStatistic;
  type: DashboardMetricType.IssueResolution;
};

type IssueDensityMetricV1 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities' | 'impactSoftwareQuality'>;
  type: DashboardMetricType.IssueDensity;
};

type ScaResolutionMetricV1 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities'>;
  statistic: ScaResolutionStatistic;
  type: DashboardMetricType.ScaResolution;
};

/** Hotspot-free V1 metric union. Must never import from `schema/v0` or `migrations`. */
export type DashboardMetricV1 =
  | RawMetricV1
  | RichMetricV1
  | IssueResolutionMetricV1
  | IssueDensityMetricV1
  | ScaResolutionMetricV1;
