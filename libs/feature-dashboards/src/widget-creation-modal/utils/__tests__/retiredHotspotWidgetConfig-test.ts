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
import { MetricKey } from '~shared/types/metrics';
import { HistoryRange, LineChartGroupBy } from '../../../data/widgets/line-chart';
import { DashboardMetricType, RichMetricKey } from '../../../data/widgets/shared';
import {
  PieChartHotspotFilter,
  PieChartHotspotSlice,
  PieChartIssueFilter,
  PieChartIssueSlice,
  PieChartMetric,
} from '../../../types/dashboard-widget';
import { PieChartPastry } from '../../../types/visualization';
import { TopListLimit, TopListRankBy, VisualizationType } from '../../../types/widget-common';
import { isRetiredHotspotWidgetConfig } from '../retiredHotspotWidgetConfig';

describe('isRetiredHotspotWidgetConfig', () => {
  it.each([
    MetricKey.security_hotspots,
    MetricKey.new_security_hotspots,
    MetricKey.security_hotspots_reviewed,
    MetricKey.new_security_hotspots_reviewed,
    MetricKey.security_review_rating,
    MetricKey.new_security_review_rating,
  ])('returns true for raw hotspot count metric %s', (metricKey) => {
    expect(
      isRetiredHotspotWidgetConfig({
        metric: { metricKey, type: DashboardMetricType.Raw },
        scope: CodeScope.Overall,
        widgetType: VisualizationType.Count,
      }),
    ).toBe(true);
  });

  it('returns true for rich hotspot lineChart and ratingBadge widgets', () => {
    expect(
      isRetiredHotspotWidgetConfig({
        groupBy: LineChartGroupBy.None,
        historyRange: HistoryRange.Last6Months,
        metric: { metricKey: RichMetricKey.Hotspots, type: DashboardMetricType.Rich },
        scope: CodeScope.Overall,
        widgetType: VisualizationType.LineChart,
      }),
    ).toBe(true);

    expect(
      isRetiredHotspotWidgetConfig({
        metricKey: MetricKey.security_review_rating,
        scope: CodeScope.Overall,
        widgetType: VisualizationType.RatingBadge,
      }),
    ).toBe(true);
  });

  it('returns true for hotspot pie/donut widgets including mixed hotspot slice or filter configs', () => {
    expect(
      isRetiredHotspotWidgetConfig({
        filter: '',
        metric: PieChartMetric.HotspotCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: PieChartIssueSlice.ImpactSeverities,
        widgetType: VisualizationType.PieChart,
      }),
    ).toBe(true);

    expect(
      isRetiredHotspotWidgetConfig({
        filter: PieChartIssueFilter.Security,
        metric: PieChartMetric.IssueCount,
        pastry: PieChartPastry.Donut,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: PieChartHotspotSlice.ReviewStatus,
        widgetType: VisualizationType.DonutChart,
      }),
    ).toBe(true);

    expect(
      isRetiredHotspotWidgetConfig({
        filter: PieChartHotspotFilter.Fixed,
        metric: PieChartMetric.IssueCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: PieChartIssueSlice.ImpactSeverities,
        widgetType: VisualizationType.PieChart,
      }),
    ).toBe(true);
  });

  it('returns false for active non-hotspot widgets', () => {
    expect(
      isRetiredHotspotWidgetConfig({
        metric: { metricKey: MetricKey.coverage, type: DashboardMetricType.Raw },
        scope: CodeScope.Overall,
        widgetType: VisualizationType.Count,
      }),
    ).toBe(false);

    expect(
      isRetiredHotspotWidgetConfig({
        metricKey: MetricKey.security_rating,
        scope: CodeScope.Overall,
        widgetType: VisualizationType.RatingBadge,
      }),
    ).toBe(false);

    expect(
      isRetiredHotspotWidgetConfig({
        filter: PieChartIssueFilter.Security,
        metric: PieChartMetric.IssueCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: PieChartIssueSlice.ImpactSeverities,
        widgetType: VisualizationType.PieChart,
      }),
    ).toBe(false);

    expect(
      isRetiredHotspotWidgetConfig({
        limit: TopListLimit.Five,
        metric: { metricKey: RichMetricKey.Issues, type: DashboardMetricType.Rich },
        rankBy: TopListRankBy.Rule,
        scope: CodeScope.Overall,
        widgetType: VisualizationType.TopList,
      }),
    ).toBe(false);
  });
});
