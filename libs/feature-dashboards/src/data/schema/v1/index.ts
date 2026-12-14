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

export { WidgetDeprecationId, type DeprecatedWidgetProps } from './deprecated';
export { RichMetricKeyV1, type DashboardMetricKeyV1, type DashboardMetricV1 } from './metric';
export {
  PieChartMetricV1,
  type DonutChartPropsV1,
  type PieChartFilterV1,
  type PieChartPropsV1,
  type PieChartSliceV1,
} from './pie-chart';
export type { DashboardWidgetPropMapV1, WidgetInstanceV1 } from './widgets';
