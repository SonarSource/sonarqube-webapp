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

import { CodeScope } from '~shared/types/dashboard-history';
import { type TopListLimitValue, type TopListRankByValue } from '../../../types/widget-common';
import {
  HistoryRange,
  type Dimensions,
  type LineChartGroupByValue,
  type Position,
} from '../common';
import type { DeprecatedWidgetProps } from './deprecated';
import type { DashboardMetricKeyV1, DashboardMetricV1 } from './metric';
import type { DonutChartPropsV1, PieChartPropsV1 } from './pie-chart';

export type RatingBadgePropsV1 = {
  metricKey: DashboardMetricKeyV1;
  scope: CodeScope;
  showBreakdown?: boolean;
};

export type CountPropsV1 = {
  metric: DashboardMetricV1;
  scope: CodeScope;
  showTrendIndicator?: boolean;
};

export type LineChartPropsV1 = {
  groupBy: LineChartGroupByValue;
  historyRange: HistoryRange;
  metric: DashboardMetricV1;
  scope: CodeScope;
  showLegend?: boolean;
};

export type TopListPropsV1 = {
  /** Number of rows the widget shows (5, 10, or 15). */
  limit: TopListLimitValue;
  metric: DashboardMetricV1;
  rankBy: TopListRankByValue;
  scope: CodeScope;
};

/** Hotspot-free V1 runtime widget prop map — includes the `deprecated` placeholder widget. */
export type DashboardWidgetPropMapV1 = {
  count: CountPropsV1;
  deprecated: DeprecatedWidgetProps;
  donutChart: DonutChartPropsV1;
  lineChart: LineChartPropsV1;
  pieChart: PieChartPropsV1;
  ratingBadge: RatingBadgePropsV1;
  topList: TopListPropsV1;
};

export type WidgetInstanceV1 = {
  [K in keyof DashboardWidgetPropMapV1]: {
    dimensions: Dimensions;
    key: string;
    position: Position;
    props: DashboardWidgetPropMapV1[K];
    type: K;
  };
}[keyof DashboardWidgetPropMapV1];
