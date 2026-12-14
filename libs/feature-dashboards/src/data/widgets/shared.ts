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
import type { Dimensions } from '../schema/common';

export {
  DashboardMetricType,
  dimensionsSchema,
  IssueStatus,
  positionSchema,
  type Dimensions,
  type MeasureFilters,
  type Position,
} from '../schema/common';
export {
  RichMetricKeyV0 as RichMetricKey,
  type DashboardMetricV0 as DashboardMetric,
} from '../schema/v0/metric';

export type DashboardSpecVersion = 0;

export const LATEST_DASHBOARD_SPEC_VERSION: DashboardSpecVersion = 0;

export type DashboardWidgetSpec<Key extends string, Props> = {
  key: Key;
  fromVersion: Record<DashboardSpecVersion, GenericSchema<unknown, Props>>;
  editBehavior: WidgetEditBehavior<Props>;
};

export type WidgetEditBehavior<WidgetProps> = {
  defaultProps: Partial<WidgetProps>;
  defaultSize: Dimensions;
  maxSize: Dimensions;
  minSize: Dimensions;
};

export function createDashboardWidgetSpec<Key extends string, Props>(
  key: Key,
  propsSchema: GenericSchema<unknown, Props>,
  editBehavior: WidgetEditBehavior<Props>,
): DashboardWidgetSpec<Key, Props> {
  return {
    key,
    fromVersion: { 0: propsSchema },
    editBehavior,
  };
}
