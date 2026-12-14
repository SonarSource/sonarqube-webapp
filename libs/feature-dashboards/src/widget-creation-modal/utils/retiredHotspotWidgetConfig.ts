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

import {
  isLegacyHotspotMetric,
  isLegacyHotspotMetricKey,
  isLegacyHotspotPieChart,
} from '../../data/schema/migrations/v0-to-v1/hotspots';
import type { CompleteWidgetConfig } from '../../data/widgets';
import { VisualizationType } from '../../types/widget-common';

export { isLegacyHotspotMetricKey as isRetiredHotspotMetricKey } from '../../data/schema/migrations/v0-to-v1/hotspots';

/**
 * Returns true when an existing dashboard widget uses a retired security hotspot metric,
 * pie/donut slice, or pie/donut filter.
 */
export function isRetiredHotspotWidgetConfig(config: CompleteWidgetConfig): boolean {
  switch (config.widgetType) {
    case VisualizationType.Count:
    case VisualizationType.LineChart:
    case VisualizationType.TopList:
      return isLegacyHotspotMetric(config.metric);
    case VisualizationType.RatingBadge:
      return isLegacyHotspotMetricKey(config.metricKey);
    case VisualizationType.PieChart:
    case VisualizationType.DonutChart:
      return isLegacyHotspotPieChart(config);
  }
}
