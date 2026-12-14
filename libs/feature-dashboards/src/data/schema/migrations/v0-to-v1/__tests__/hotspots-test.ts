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
import { PieChartPastry } from '../../../../../types/visualization';
import { TopListLimit, TopListRankBy } from '../../../../../types/widget-common';
import {
  DashboardMetricType,
  HistoryRange,
  IssueFilter,
  IssueSlice,
  LineChartGroupBy,
} from '../../../common';
import {
  HotspotFilterV0,
  HotspotSliceV0,
  PieChartMetricV0,
  RichMetricKeyV0,
  type WidgetInstanceV0,
} from '../../../v0';
import { WidgetDeprecationId } from '../../../v1';
import {
  migrateWidgetPropsV0ToV1,
  migrateWidgetV0ToV1,
  resolveEligibleDrilldownWidget,
  type WidgetPropsEntryV0,
} from '..';
import { isLegacyHotspotMetricKey } from '../hotspots';

const baseLayout = {
  dimensions: { height: 6, width: 6 },
  key: 'widget-1',
  position: { x: 0, y: 0 },
};

function matchesDashboardMetricKeyV1Exclusion(key: MetricKey): boolean {
  return (
    key.includes(MetricKey.security_hotspots) || key.includes(MetricKey.security_review_rating)
  );
}

describe('V0 -> V1 hotspot deprecation migration', () => {
  it.each<{
    name: string;
    widget: WidgetInstanceV0;
  }>([
    {
      name: 'raw security_hotspots count widget',
      widget: {
        ...baseLayout,
        props: {
          metric: { metricKey: MetricKey.security_hotspots, type: DashboardMetricType.Raw },
          scope: CodeScope.Overall,
        },
        type: 'count',
      },
    },
    {
      name: 'rich hotspotCount count widget',
      widget: {
        ...baseLayout,
        props: {
          metric: { metricKey: RichMetricKeyV0.Hotspots, type: DashboardMetricType.Rich },
          scope: CodeScope.New,
        },
        type: 'count',
      },
    },
    {
      name: 'security_hotspots_reviewed lineChart widget',
      widget: {
        ...baseLayout,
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
    },
    {
      name: 'security_review_rating ratingBadge widget',
      widget: {
        ...baseLayout,
        props: {
          metricKey: MetricKey.security_review_rating,
          scope: CodeScope.Overall,
          showBreakdown: true,
        },
        type: 'ratingBadge',
      },
    },
    {
      name: 'hotspot topList widget',
      widget: {
        ...baseLayout,
        props: {
          limit: TopListLimit.Five,
          metric: { metricKey: RichMetricKeyV0.Hotspots, type: DashboardMetricType.Rich },
          rankBy: TopListRankBy.Rule,
          scope: CodeScope.Overall,
        },
        type: 'topList',
      },
    },
    {
      name: 'project hotspot pieChart with filter',
      widget: {
        ...baseLayout,
        props: {
          filter: HotspotFilterV0.ToReview,
          metric: PieChartMetricV0.HotspotCount,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: HotspotSliceV0.ReviewPriority,
        },
        type: 'pieChart',
      },
    },
    {
      name: 'hotspot donutChart with securityCategory slice',
      widget: {
        ...baseLayout,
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
    },
    {
      name: 'mixed pieChart using issueCount with a hotspot-only slice',
      widget: {
        ...baseLayout,
        props: {
          filter: IssueFilter.Security,
          metric: PieChartMetricV0.IssueCount,
          scope: CodeScope.Overall,
          showLegend: false,
          slice: HotspotSliceV0.ReviewStatus,
        },
        type: 'pieChart',
      },
    },
    {
      name: 'mixed pieChart using issueCount with a hotspot-only filter',
      widget: {
        ...baseLayout,
        props: {
          filter: HotspotFilterV0.Fixed,
          metric: PieChartMetricV0.IssueCount,
          scope: CodeScope.Overall,
          showLegend: false,
          slice: IssueSlice.ImpactSeverities,
        },
        type: 'pieChart',
      },
    },
  ])('retires $name into a valid V1 deprecated widget', ({ widget }) => {
    const migratedInstance = migrateWidgetV0ToV1(widget);

    expect(migratedInstance).toEqual({
      dimensions: widget.dimensions,
      key: widget.key,
      position: widget.position,
      props: {
        deprecationId: WidgetDeprecationId.SecurityHotspots,
        originalWidget: widget,
        scope: widget.props.scope,
      },
      type: 'deprecated',
    });

    const entry = { props: widget.props, type: widget.type } as WidgetPropsEntryV0;
    expect(migrateWidgetPropsV0ToV1(entry)).toEqual({
      props: {
        deprecationId: WidgetDeprecationId.SecurityHotspots,
        originalWidget: entry,
        scope: widget.props.scope,
      },
      type: 'deprecated',
    });
  });

  it('passes active non-hotspot widgets through to valid hotspot-free V1 schemas', () => {
    const widgets: WidgetInstanceV0[] = [
      {
        ...baseLayout,
        key: 'count-1',
        props: {
          metric: { metricKey: MetricKey.coverage, type: DashboardMetricType.Raw },
          scope: CodeScope.Overall,
        },
        type: 'count',
      },
      {
        ...baseLayout,
        key: 'line-1',
        props: {
          groupBy: LineChartGroupBy.Severity,
          historyRange: HistoryRange.Last3Months,
          metric: { metricKey: RichMetricKeyV0.Issues, type: DashboardMetricType.Rich },
          scope: CodeScope.Overall,
        },
        type: 'lineChart',
      },
      {
        ...baseLayout,
        key: 'badge-1',
        props: { metricKey: MetricKey.security_rating, scope: CodeScope.Overall },
        type: 'ratingBadge',
      },
      {
        ...baseLayout,
        key: 'pie-1',
        props: {
          filter: '',
          metric: PieChartMetricV0.IssueCount,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: IssueSlice.ImpactSeverities,
        },
        type: 'pieChart',
      },
      {
        ...baseLayout,
        key: 'donut-1',
        props: {
          filter: '',
          metric: PieChartMetricV0.IssueCount,
          pastry: PieChartPastry.Donut,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: IssueSlice.Rules,
        },
        type: 'donutChart',
      },
      {
        ...baseLayout,
        key: 'top-1',
        props: {
          limit: TopListLimit.Five,
          metric: { metricKey: RichMetricKeyV0.Issues, type: DashboardMetricType.Rich },
          rankBy: TopListRankBy.Rule,
          scope: CodeScope.Overall,
        },
        type: 'topList',
      },
    ];

    const [count, line, badge, pie, donut, top] = widgets.map((widget) =>
      migrateWidgetV0ToV1(widget),
    );
    expect(count.type).toBe('count');
    expect(count.props).toEqual(widgets[0].props);
    expect(line.type).toBe('lineChart');
    expect(line.props).toEqual(widgets[1].props);
    expect(badge.type).toBe('ratingBadge');
    expect(badge.props).toEqual(widgets[2].props);
    expect(pie.type).toBe('pieChart');
    expect(pie.props).toEqual(widgets[3].props);
    expect(donut.type).toBe('donutChart');
    expect(donut.props).toEqual(widgets[4].props);
    expect(top.type).toBe('topList');
    expect(top.props).toEqual(widgets[5].props);
  });

  it('retires a hotspot metric independently of pie slice and filter', () => {
    const widget: WidgetInstanceV0 = {
      ...baseLayout,
      type: 'pieChart',
      props: {
        filter: '',
        metric: PieChartMetricV0.HotspotCount,
        scope: CodeScope.Overall,
        showLegend: true,
        slice: IssueSlice.Rules,
      },
    };
    expect(migrateWidgetV0ToV1(widget).type).toBe('deprecated');
  });

  it('keeps issue density active without a raw or rich metric key', () => {
    const widget: WidgetInstanceV0 = {
      ...baseLayout,
      type: 'count',
      props: {
        metric: { type: DashboardMetricType.IssueDensity },
        scope: CodeScope.Overall,
      },
    };
    expect(migrateWidgetV0ToV1(widget)).toEqual(widget);
  });

  it('keeps runtime hotspot metric key detection in sync with DashboardMetricKeyV1 pattern', () => {
    const allMetricKeys = Object.values(MetricKey);
    const runtimeHotspotKeys = allMetricKeys.filter((key) => isLegacyHotspotMetricKey(key));
    const typePatternHotspotKeys = allMetricKeys.filter(matchesDashboardMetricKeyV1Exclusion);

    expect(runtimeHotspotKeys).toEqual(typePatternHotspotKeys);
  });

  it('resolves drilldown eligibility according to the hotspot retirement flag', () => {
    const hotspotWidget: WidgetInstanceV0 = {
      ...baseLayout,
      type: 'count',
      props: {
        metric: { metricKey: MetricKey.security_hotspots, type: DashboardMetricType.Raw },
        scope: CodeScope.Overall,
      },
    };
    const activeWidget: WidgetInstanceV0 = {
      ...baseLayout,
      type: 'count',
      props: {
        metric: { metricKey: MetricKey.bugs, type: DashboardMetricType.Raw },
        scope: CodeScope.Overall,
      },
    };

    expect(resolveEligibleDrilldownWidget(undefined, true)).toBeUndefined();
    expect(resolveEligibleDrilldownWidget(hotspotWidget, false)).toBe(hotspotWidget);
    expect(resolveEligibleDrilldownWidget(hotspotWidget, true)).toBeUndefined();
    expect(resolveEligibleDrilldownWidget(activeWidget, true)).toEqual(activeWidget);
  });
});
