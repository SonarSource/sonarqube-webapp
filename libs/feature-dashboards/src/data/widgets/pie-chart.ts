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
import { pieChartPropsSchemaV0, type PieChartPropsV0 } from '../schema/v0/pie-chart';
import {
  createDashboardWidgetSpec,
  type DashboardWidgetSpec,
  type WidgetEditBehavior,
} from './shared';

export { IssueFilter, IssueSlice, LineSlice, ProjectSlice } from '../schema/common';
export {
  HotspotFilterV0 as HotspotFilter,
  HotspotSliceV0 as HotspotSlice,
  PieChartMetricV0 as Metric,
  type PieChartFilterV0 as Filter,
  type PieChartSliceV0 as Slice,
} from '../schema/v0/pie-chart';

const key = 'pieChart' as const;

export type Props = PieChartPropsV0;

export const pieChartEditBehavior: WidgetEditBehavior<
  Pick<PieChartPropsV0, 'scope' | 'showLegend'>
> = {
  defaultProps: { scope: CodeScope.Overall, showLegend: true },
  defaultSize: { width: 6, height: 6 },
  minSize: { width: 4, height: 6 },
  maxSize: { width: 12, height: 8 },
};

export const spec: DashboardWidgetSpec<typeof key, PieChartPropsV0> = createDashboardWidgetSpec<
  typeof key,
  PieChartPropsV0
>(key, pieChartPropsSchemaV0, pieChartEditBehavior);
