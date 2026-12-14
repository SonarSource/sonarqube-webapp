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
import { PieChartPastry } from '../../../types/visualization';
import { IssueFilter, IssueSlice, LineSlice, ProjectSlice, type IssueStatus } from '../common';
import { RichMetricKeyV1 } from './metric';

const PIE_CHART_METRICS_V1 = [
  RichMetricKeyV1.Issues,
  RichMetricKeyV1.Lines,
  RichMetricKeyV1.Projects,
] as const;

export type PieChartMetricV1 = (typeof PIE_CHART_METRICS_V1)[number];

export const PieChartMetricV1 = {
  IssueCount: RichMetricKeyV1.Issues,
  LineCount: RichMetricKeyV1.Lines,
  ProjectCount: RichMetricKeyV1.Projects,
} as const satisfies Record<string, PieChartMetricV1>;

export type PieChartSliceV1 = IssueSlice | LineSlice | ProjectSlice;

export type PieChartFilterV1 = IssueFilter | '';

/** Hotspot-free V1 props for `pieChart`. Must never import from `schema/v0` or `migrations`. */
export type PieChartPropsV1 = {
  issueStatuses?: IssueStatus[];
  filter: PieChartFilterV1;
  metric: PieChartMetricV1;
  pastry?: PieChartPastry;
  scope: CodeScope;
  showLegend: boolean;
  slice: PieChartSliceV1;
};

/** Hotspot-free V1 props for `donutChart`. */
export type DonutChartPropsV1 = PieChartPropsV1 & {
  pastry: PieChartPastry.Donut;
};
