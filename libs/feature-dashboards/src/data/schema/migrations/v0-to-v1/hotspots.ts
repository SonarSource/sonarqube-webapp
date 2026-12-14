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
import { DashboardMetricType } from '../../common';
import {
  HotspotFilterV0,
  HotspotSliceV0,
  PieChartMetricV0,
  RichMetricKeyV0,
  type DashboardMetricV0,
  type DonutChartPropsV0,
  type PieChartPropsV0,
} from '../../v0';

const LEGACY_HOTSPOT_METRIC_KEYS = new Set<string>([
  RichMetricKeyV0.Hotspots,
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

const HOTSPOT_PIE_SLICES = new Set<string>(Object.values(HotspotSliceV0));
const HOTSPOT_PIE_FILTERS = new Set<string>(Object.values(HotspotFilterV0));

export function isLegacyHotspotMetricKey(metricKey: string): boolean {
  return LEGACY_HOTSPOT_METRIC_KEYS.has(metricKey);
}

export function isLegacyHotspotPieFilter(filter: string): boolean {
  return HOTSPOT_PIE_FILTERS.has(filter);
}

export function isLegacyHotspotMetric(metric: DashboardMetricV0): boolean {
  if (metric.type === DashboardMetricType.Raw || metric.type === DashboardMetricType.Rich) {
    return isLegacyHotspotMetricKey(metric.metricKey);
  }
  return false;
}

/**
 * V0 pie/donut schemas permitted hotspot slices or filters independently of the selected metric;
 * retire any widget that references a hotspot metric, slice, or filter.
 */
export function isLegacyHotspotPieChart(props: PieChartPropsV0 | DonutChartPropsV0): boolean {
  return (
    props.metric === PieChartMetricV0.HotspotCount ||
    HOTSPOT_PIE_SLICES.has(props.slice) ||
    isLegacyHotspotPieFilter(props.filter)
  );
}
