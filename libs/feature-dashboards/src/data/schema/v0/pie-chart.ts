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
import { CodeScope } from '~shared/types/dashboard-history';
import { PieChartPastry } from '../../../types/visualization';
import {
  IssueFilter,
  IssueSlice,
  issueStatusesSchema,
  LineSlice,
  ProjectSlice,
  type IssueStatus,
} from '../common';
import { RichMetricKeyV0 } from './metric';

const PIE_CHART_METRICS_V0 = [
  RichMetricKeyV0.Issues,
  RichMetricKeyV0.Hotspots,
  RichMetricKeyV0.Lines,
  RichMetricKeyV0.Projects,
] as const;

export type PieChartMetricV0 = (typeof PIE_CHART_METRICS_V0)[number];

export const PieChartMetricV0 = {
  IssueCount: RichMetricKeyV0.Issues,
  HotspotCount: RichMetricKeyV0.Hotspots,
  LineCount: RichMetricKeyV0.Lines,
  ProjectCount: RichMetricKeyV0.Projects,
} as const satisfies Record<string, PieChartMetricV0>;

const metricSchemaV0 = v.union([
  v.literal(RichMetricKeyV0.Issues),
  v.literal(RichMetricKeyV0.Hotspots),
  v.literal(RichMetricKeyV0.Lines),
  v.literal(RichMetricKeyV0.Projects),
]) satisfies GenericSchema<unknown, PieChartMetricV0>;

export enum HotspotSliceV0 {
  ReviewPriority = 'reviewPriority',
  ReviewStatus = 'reviewStatus',
  SecurityCategory = 'securityCategory',
}

export enum HotspotFilterV0 {
  Fixed = 'fixed',
  Safe = 'safe',
  ToReview = 'toReview',
}

export type PieChartSliceV0 = IssueSlice | HotspotSliceV0 | LineSlice | ProjectSlice;

export type PieChartFilterV0 = IssueFilter | HotspotFilterV0 | '';

const filterSchemaV0 = v.union([
  v.literal(''),
  v.enum(IssueFilter),
  v.enum(HotspotFilterV0),
]) satisfies GenericSchema<unknown, PieChartFilterV0>;

const sliceSchemaV0 = v.union([
  v.enum(IssueSlice),
  v.enum(HotspotSliceV0),
  v.enum(LineSlice),
  v.enum(ProjectSlice),
]) satisfies GenericSchema<unknown, PieChartSliceV0>;

export const pieChartPropsEntriesV0 = {
  issueStatuses: issueStatusesSchema,
  filter: filterSchemaV0,
  metric: metricSchemaV0,
  scope: v.enum(CodeScope),
  showLegend: v.boolean(),
  slice: sliceSchemaV0,
};

/** Frozen V0 wire props for `pieChart` — includes hotspot metric, slices, and filters. */
export type PieChartPropsV0 = {
  issueStatuses?: IssueStatus[];
  filter: PieChartFilterV0;
  metric: PieChartMetricV0;
  pastry?: PieChartPastry;
  scope: CodeScope;
  showLegend: boolean;
  slice: PieChartSliceV0;
};

export const pieChartPropsSchemaV0 = v.object({
  ...pieChartPropsEntriesV0,
  pastry: v.optional(v.enum(PieChartPastry)),
}) satisfies GenericSchema<unknown, PieChartPropsV0>;

/** Frozen V0 wire props for `donutChart` — includes hotspot metric, slices, and filters. */
export type DonutChartPropsV0 = PieChartPropsV0 & {
  pastry: PieChartPastry.Donut;
};

export const donutChartPropsSchemaV0 = v.object({
  ...pieChartPropsEntriesV0,
  pastry: v.literal(PieChartPastry.Donut),
}) satisfies GenericSchema<unknown, DonutChartPropsV0>;
