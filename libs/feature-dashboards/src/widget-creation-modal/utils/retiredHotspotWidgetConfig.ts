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

import { MetricKey } from '~shared/types/metrics';
import type { CompleteWidgetConfig } from '../../data/widgets';
import {
  type DashboardMetric,
  DashboardMetricType,
  RichMetricKey,
} from '../../data/widgets/shared';
import {
  PieChartHotspotFilter,
  PieChartHotspotSlice,
  PieChartMetric,
} from '../../types/dashboard-widget';
import { VisualizationType } from '../../types/widget-common';

const RETIRED_HOTSPOT_METRIC_KEYS = new Set<string>([
  RichMetricKey.Hotspots,
  MetricKey.security_hotspots,
  MetricKey.new_security_hotspots,
  MetricKey.security_hotspots_reviewed,
  MetricKey.new_security_hotspots_reviewed,
  MetricKey.security_review_rating,
  MetricKey.new_security_review_rating,
  MetricKey.security_review_rating_distribution,
  MetricKey.new_security_review_rating_distribution,
  MetricKey.security_review_rating_effort,
  MetricKey.security_review_rating_with_aica,
  MetricKey.security_review_rating_without_aica,
  MetricKey.new_security_review_rating_with_aica,
  MetricKey.new_security_review_rating_without_aica,
  MetricKey.last_change_on_security_review_rating,
]);

const RETIRED_HOTSPOT_PIE_SLICES = new Set<string>(Object.values(PieChartHotspotSlice));
const RETIRED_HOTSPOT_PIE_FILTERS = new Set<string>(Object.values(PieChartHotspotFilter));

export function isRetiredHotspotMetricKey(metricKey: string): boolean {
  return RETIRED_HOTSPOT_METRIC_KEYS.has(metricKey);
}

function isRetiredHotspotDashboardMetric(metric: DashboardMetric): boolean {
  if (metric.type === DashboardMetricType.Raw || metric.type === DashboardMetricType.Rich) {
    return isRetiredHotspotMetricKey(metric.metricKey);
  }
  return false;
}

/**
 * Returns true when an existing dashboard widget uses a retired security hotspot metric,
 * pie/donut slice, or pie/donut filter.
 */
export function isRetiredHotspotWidgetConfig(config: CompleteWidgetConfig): boolean {
  switch (config.widgetType) {
    case VisualizationType.Count:
    case VisualizationType.LineChart:
    case VisualizationType.TopList:
      return isRetiredHotspotDashboardMetric(config.metric);
    case VisualizationType.RatingBadge:
      return RETIRED_HOTSPOT_METRIC_KEYS.has(config.metricKey);
    case VisualizationType.PieChart:
    case VisualizationType.DonutChart:
      return (
        config.metric === PieChartMetric.HotspotCount ||
        RETIRED_HOTSPOT_PIE_SLICES.has(config.slice) ||
        RETIRED_HOTSPOT_PIE_FILTERS.has(config.filter)
      );
  }
}
