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

import type { GenericSchema } from 'valibot';
import * as v from 'valibot';
import { SoftwareImpactSeverity, SoftwareQuality } from '~shared/types/clean-code-taxonomy';
import { IssueResolutionStatistic, ScaResolutionStatistic } from '~shared/types/dashboard-history';
import { MetricKey } from '~shared/types/metrics';
import { DashboardMetricType, measureFiltersSchema, type MeasureFilters } from '../common';

/** Frozen V0 rich metric keys — retains `Hotspots` for persisted V0 layouts. */
export const RichMetricKeyV0 = {
  Hotspots: 'hotspotCount',
  Issues: 'issueCount',
  Lines: 'lineCount',
  Projects: 'projectCount',
} as const;

export type RichMetricKeyV0 = (typeof RichMetricKeyV0)[keyof typeof RichMetricKeyV0];

type RawMetricV0 = {
  metricKey: MetricKey;
  type: DashboardMetricType.Raw;
};

type RichMetricV0 = {
  measureFilters?: MeasureFilters;
  metricKey: RichMetricKeyV0;
  type: DashboardMetricType.Rich;
};

type IssueResolutionMetricV0 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities' | 'impactSoftwareQuality'>;
  statistic: IssueResolutionStatistic;
  type: DashboardMetricType.IssueResolution;
};

type IssueDensityMetricV0 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities' | 'impactSoftwareQuality'>;
  type: DashboardMetricType.IssueDensity;
};

type ScaResolutionMetricV0 = {
  measureFilters?: Pick<MeasureFilters, 'impactSeverities'>;
  statistic: ScaResolutionStatistic;
  type: DashboardMetricType.ScaResolution;
};

/** Frozen V0 persisted metric union. Must never import from `schema/v1` or `migrations`. */
export type DashboardMetricV0 =
  | RawMetricV0
  | RichMetricV0
  | IssueResolutionMetricV0
  | IssueDensityMetricV0
  | ScaResolutionMetricV0;

const rawMetricSchemaV0 = v.object({
  metricKey: v.enum(MetricKey),
  type: v.literal(DashboardMetricType.Raw),
}) satisfies GenericSchema<unknown, RawMetricV0>;

const richMetricSchemaV0 = v.object({
  measureFilters: v.optional(measureFiltersSchema),
  metricKey: v.enum(RichMetricKeyV0),
  type: v.literal(DashboardMetricType.Rich),
}) satisfies GenericSchema<unknown, RichMetricV0>;

const issueResolutionMeasureFiltersSchemaV0 = v.optional(
  v.object({
    impactSeverities: v.optional(v.array(v.enum(SoftwareImpactSeverity))),
    impactSoftwareQuality: v.optional(v.enum(SoftwareQuality)),
  }),
);

const issueResolutionMetricSchemaV0 = v.object({
  measureFilters: issueResolutionMeasureFiltersSchemaV0,
  statistic: v.enum(IssueResolutionStatistic),
  type: v.literal(DashboardMetricType.IssueResolution),
}) satisfies GenericSchema<unknown, IssueResolutionMetricV0>;

const issueDensityMetricSchemaV0 = v.object({
  measureFilters: v.optional(
    v.object({
      impactSeverities: v.optional(v.array(v.enum(SoftwareImpactSeverity))),
      impactSoftwareQuality: v.optional(v.enum(SoftwareQuality)),
    }),
  ),
  type: v.literal(DashboardMetricType.IssueDensity),
}) satisfies GenericSchema<unknown, IssueDensityMetricV0>;

const scaResolutionMetricSchemaV0 = v.object({
  measureFilters: v.optional(
    v.object({
      impactSeverities: v.optional(v.array(v.enum(SoftwareImpactSeverity))),
    }),
  ),
  statistic: v.optional(v.enum(ScaResolutionStatistic), ScaResolutionStatistic.ScaMTTR),
  type: v.literal(DashboardMetricType.ScaResolution),
}) satisfies GenericSchema<unknown, ScaResolutionMetricV0>;

export const dashboardMetricSchemaV0 = v.variant('type', [
  rawMetricSchemaV0,
  richMetricSchemaV0,
  issueResolutionMetricSchemaV0,
  issueDensityMetricSchemaV0,
  scaResolutionMetricSchemaV0,
]) satisfies GenericSchema<unknown, DashboardMetricV0>;
