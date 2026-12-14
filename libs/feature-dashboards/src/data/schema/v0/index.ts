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

export { RichMetricKeyV0, type DashboardMetricV0 } from './metric';
export {
  HotspotFilterV0,
  HotspotSliceV0,
  PieChartMetricV0,
  type DonutChartPropsV0,
  type PieChartFilterV0,
  type PieChartPropsV0,
  type PieChartSliceV0,
} from './pie-chart';
export type { DashboardWidgetPropMapV0, WidgetInstanceV0 } from './widgets';
