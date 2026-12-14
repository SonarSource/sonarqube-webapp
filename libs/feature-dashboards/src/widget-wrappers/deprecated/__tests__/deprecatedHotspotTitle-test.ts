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
import {
  DashboardMetricType,
  HistoryRange,
  IssueFilter,
  IssueSlice,
  LineChartGroupBy,
} from '../../../data/schema/common';
import type { WidgetPropsEntryV0 } from '../../../data/schema/migrations/v0-to-v1';
import {
  HotspotFilterV0,
  HotspotSliceV0,
  PieChartMetricV0,
  RichMetricKeyV0,
} from '../../../data/schema/v0';
import { PieChartPastry } from '../../../types/visualization';
import { TopListLimit, TopListRankBy } from '../../../types/widget-common';
import {
  formatDeprecatedHotspotTitle,
  type DeprecatedHotspotTitleContext,
} from '../deprecatedHotspotTitle';

function makeContext(
  layoutDomain: 'portfolio' | 'project' = 'project',
  isStandardMode = false,
): DeprecatedHotspotTitleContext {
  return {
    formatMessage: ((
      descriptor: { id: string },
      values?: { limit?: number; metric?: string; rankBy?: string; title?: string },
    ) => {
      if (descriptor.id === 'dashboard.widget.title.over_time') {
        return `${values?.title} over time`;
      }
      if (descriptor.id === 'dashboard.top_list.widget_title') {
        return `Top ${values?.limit} ${values?.metric} by ${values?.rankBy}`;
      }
      return descriptor.id;
    }) as DeprecatedHotspotTitleContext['formatMessage'],
    getLocalizedMetricName: ({ key }) => `metric:${key}`,
    isStandardMode,
    layoutDomain,
  };
}

describe('formatDeprecatedHotspotTitle', () => {
  it.each<{
    expectedTitle: string;
    layoutDomain?: 'portfolio' | 'project';
    name: string;
    widget: WidgetPropsEntryV0;
  }>([
    {
      name: 'raw security_hotspots count widget',
      widget: {
        props: {
          metric: { metricKey: MetricKey.security_hotspots, type: DashboardMetricType.Raw },
          scope: CodeScope.Overall,
        },
        type: 'count',
      },
      expectedTitle: `metric:${MetricKey.security_hotspots}`,
    },
    {
      name: 'rich hotspotCount count widget',
      widget: {
        props: {
          metric: { metricKey: RichMetricKeyV0.Hotspots, type: DashboardMetricType.Rich },
          scope: CodeScope.New,
        },
        type: 'count',
      },
      expectedTitle: `metric:${MetricKey.security_hotspots}`,
    },
    {
      name: 'security_hotspots_reviewed lineChart widget',
      widget: {
        props: {
          groupBy: LineChartGroupBy.None,
          historyRange: HistoryRange.Last6Months,
          metric: {
            metricKey: MetricKey.security_hotspots_reviewed,
            type: DashboardMetricType.Raw,
          },
          scope: CodeScope.Overall,
        },
        type: 'lineChart',
      },
      expectedTitle: `metric:${MetricKey.security_hotspots_reviewed} over time`,
    },
    {
      name: 'security_review_rating ratingBadge widget',
      widget: {
        props: {
          metricKey: MetricKey.security_review_rating,
          scope: CodeScope.Overall,
          showBreakdown: true,
        },
        type: 'ratingBadge',
      },
      expectedTitle: `metric:${MetricKey.security_review_rating}`,
    },
    {
      name: 'hotspot topList widget',
      widget: {
        props: {
          limit: TopListLimit.Five,
          metric: { metricKey: RichMetricKeyV0.Hotspots, type: DashboardMetricType.Rich },
          rankBy: TopListRankBy.Rule,
          scope: CodeScope.Overall,
        },
        type: 'topList',
      },
      expectedTitle: `Top 5 metric:${MetricKey.security_hotspots} by dashboard.top_list.title.rank_by.rule`,
    },
    {
      name: 'project hotspot pieChart with filter',
      widget: {
        props: {
          filter: HotspotFilterV0.ToReview,
          metric: PieChartMetricV0.HotspotCount,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: HotspotSliceV0.ReviewPriority,
        },
        type: 'pieChart',
      },
      expectedTitle:
        'hotspot.filters.status.TO_REVIEW dashboard.pie_chart.header.metric.hotspot_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.review_priority',
    },
    {
      name: 'portfolio hotspot donutChart with securityCategory remaps slice label to rules',
      layoutDomain: 'portfolio',
      widget: {
        props: {
          filter: '',
          metric: PieChartMetricV0.HotspotCount,
          pastry: PieChartPastry.Donut,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: HotspotSliceV0.SecurityCategory,
        },
        type: 'donutChart',
      },
      expectedTitle:
        'dashboard.pie_chart.header.metric.hotspot_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.rules',
    },
    {
      name: 'mixed pieChart using issueCount with a hotspot-only slice',
      widget: {
        props: {
          filter: '',
          metric: PieChartMetricV0.IssueCount,
          scope: CodeScope.Overall,
          showLegend: false,
          slice: HotspotSliceV0.ReviewStatus,
        },
        type: 'pieChart',
      },
      expectedTitle:
        'dashboard.pie_chart.header.metric.issue_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.review_status',
    },
    {
      name: 'mixed pieChart using issueCount with a hotspot-only filter',
      widget: {
        props: {
          filter: HotspotFilterV0.Fixed,
          metric: PieChartMetricV0.IssueCount,
          scope: CodeScope.Overall,
          showLegend: false,
          slice: IssueSlice.ImpactSeverities,
        },
        type: 'pieChart',
      },
      expectedTitle:
        'hotspot.filters.status.FIXED dashboard.pie_chart.header.metric.issue_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.impact_severities',
    },
  ])('formats $name', ({ expectedTitle, layoutDomain, widget }) => {
    expect(formatDeprecatedHotspotTitle(widget, makeContext(layoutDomain))).toBe(expectedTitle);
  });

  it('uses Standard Experience wording for retired mixed pie charts when isStandardMode is true', () => {
    const standardContext = makeContext('project', true);

    const qualityFilterHotspotSlice: WidgetPropsEntryV0 = {
      props: {
        filter: IssueFilter.Security,
        metric: PieChartMetricV0.IssueCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: HotspotSliceV0.ReviewStatus,
      },
      type: 'pieChart',
    };

    expect(formatDeprecatedHotspotTitle(qualityFilterHotspotSlice, standardContext)).toBe(
      'issue.type.VULNERABILITY.plural dashboard.pie_chart.header.metric.issue_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.review_status',
    );

    const hotspotFilterQualitySlice: WidgetPropsEntryV0 = {
      props: {
        filter: HotspotFilterV0.Fixed,
        metric: PieChartMetricV0.IssueCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: IssueSlice.ImpactSoftwareQualities,
      },
      type: 'pieChart',
    };

    expect(formatDeprecatedHotspotTitle(hotspotFilterQualitySlice, standardContext)).toBe(
      'hotspot.filters.status.FIXED dashboard.pie_chart.header.metric.issue_count dashboard.pie_chart.header.join_by issues.facet.types',
    );
  });
});
