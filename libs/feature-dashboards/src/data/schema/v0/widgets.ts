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
import { MetricKey } from '~shared/types/metrics';
import {
  TopListLimit,
  TopListRankBy,
  type TopListLimitValue,
  type TopListRankByValue,
} from '../../../types/widget-common';
import {
  DEFAULT_LINE_CHART_GROUP_BY,
  HistoryRange,
  lineChartGroupBySchema,
  type Dimensions,
  type LineChartGroupByValue,
  type Position,
} from '../common';
import { dashboardMetricSchemaV0, type DashboardMetricV0 } from './metric';
import type { DonutChartPropsV0, PieChartPropsV0 } from './pie-chart';

export type RatingBadgePropsV0 = {
  metricKey: MetricKey;
  scope: CodeScope;
  showBreakdown?: boolean;
};

export const ratingBadgePropsSchemaV0 = v.object({
  metricKey: v.enum(MetricKey),
  scope: v.enum(CodeScope),
  showBreakdown: v.optional(v.boolean()),
}) satisfies GenericSchema<unknown, RatingBadgePropsV0>;

export type CountPropsV0 = {
  metric: DashboardMetricV0;
  scope: CodeScope;
  showTrendIndicator?: boolean;
};

export const countPropsSchemaV0 = v.object({
  metric: dashboardMetricSchemaV0,
  scope: v.enum(CodeScope),
  showTrendIndicator: v.optional(v.boolean()),
}) satisfies GenericSchema<unknown, CountPropsV0>;

export type LineChartPropsV0 = {
  groupBy: LineChartGroupByValue;
  historyRange: HistoryRange;
  metric: DashboardMetricV0;
  scope: CodeScope;
  showLegend?: boolean;
};

export const lineChartPropsSchemaV0 = v.object({
  groupBy: v.optional(lineChartGroupBySchema, DEFAULT_LINE_CHART_GROUP_BY),
  historyRange: v.enum(HistoryRange),
  metric: dashboardMetricSchemaV0,
  scope: v.enum(CodeScope),
  showLegend: v.optional(v.boolean()),
}) satisfies GenericSchema<unknown, LineChartPropsV0>;

const rankBySchemaV0 = v.enum(TopListRankBy) satisfies GenericSchema<unknown, TopListRankByValue>;
const limitSchemaV0 = v.enum(TopListLimit) satisfies GenericSchema<unknown, TopListLimitValue>;

export type TopListPropsV0 = {
  /** Number of rows the widget shows (5, 10, or 15). */
  limit: TopListLimitValue;
  metric: DashboardMetricV0;
  rankBy: TopListRankByValue;
  scope: CodeScope;
};

export const topListPropsSchemaV0 = v.object({
  limit: limitSchemaV0,
  metric: dashboardMetricSchemaV0,
  rankBy: rankBySchemaV0,
  scope: v.enum(CodeScope),
}) satisfies GenericSchema<unknown, TopListPropsV0>;

export type DashboardWidgetPropMapV0 = {
  count: CountPropsV0;
  donutChart: DonutChartPropsV0;
  lineChart: LineChartPropsV0;
  pieChart: PieChartPropsV0;
  ratingBadge: RatingBadgePropsV0;
  topList: TopListPropsV0;
};

export type WidgetInstanceV0 = {
  [K in keyof DashboardWidgetPropMapV0]: {
    dimensions: Dimensions;
    key: string;
    position: Position;
    props: DashboardWidgetPropMapV0[K];
    type: K;
  };
}[keyof DashboardWidgetPropMapV0];
