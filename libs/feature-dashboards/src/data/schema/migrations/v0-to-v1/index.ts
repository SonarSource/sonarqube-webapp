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

import { DashboardMetricType } from '../../common';
import {
  type DashboardMetricV0,
  type DashboardWidgetPropMapV0,
  type DonutChartPropsV0,
  type PieChartPropsV0,
  type WidgetInstanceV0,
} from '../../v0';
import {
  type DashboardMetricKeyV1,
  type DashboardMetricV1,
  type DashboardWidgetPropMapV1,
  type DonutChartPropsV1,
  type PieChartFilterV1,
  type PieChartMetricV1,
  type PieChartPropsV1,
  type PieChartSliceV1,
  type RichMetricKeyV1,
  WidgetDeprecationId,
  type WidgetInstanceV1,
} from '../../v1';
import {
  isLegacyHotspotMetric,
  isLegacyHotspotMetricKey,
  isLegacyHotspotPieChart,
} from './hotspots';

export type WidgetPropsEntryV0 = {
  [K in keyof DashboardWidgetPropMapV0]: { props: DashboardWidgetPropMapV0[K]; type: K };
}[keyof DashboardWidgetPropMapV0];

export type WidgetPropsEntryV1 = {
  [K in keyof DashboardWidgetPropMapV1]: { props: DashboardWidgetPropMapV1[K]; type: K };
}[keyof DashboardWidgetPropMapV1];

function toDeprecatedHotspotProps(
  widget: WidgetPropsEntryV0,
): Extract<WidgetPropsEntryV1, { type: 'deprecated' }> {
  return {
    props: {
      deprecationId: WidgetDeprecationId.SecurityHotspots,
      originalWidget: widget,
      scope: widget.props.scope,
    },
    type: 'deprecated',
  };
}

/** Narrows a non-hotspot V0 metric to V1 after `isLegacyHotspotMetric` has ruled out hotspots. */
function narrowNonHotspotMetric(metric: DashboardMetricV0): DashboardMetricV1 {
  switch (metric.type) {
    case DashboardMetricType.Raw:
      return {
        ...metric,
        metricKey: metric.metricKey as DashboardMetricKeyV1,
      };
    case DashboardMetricType.Rich:
      return {
        ...metric,
        metricKey: metric.metricKey as RichMetricKeyV1,
      };
    case DashboardMetricType.IssueResolution:
    case DashboardMetricType.IssueDensity:
    case DashboardMetricType.ScaResolution:
      return metric;
  }
}

function narrowNonHotspotPieProps(props: PieChartPropsV0): PieChartPropsV1 {
  return {
    ...props,
    filter: props.filter as PieChartFilterV1,
    metric: props.metric as PieChartMetricV1,
    slice: props.slice as PieChartSliceV1,
  };
}

function narrowNonHotspotDonutProps(props: DonutChartPropsV0): DonutChartPropsV1 {
  return {
    ...narrowNonHotspotPieProps(props),
    pastry: props.pastry,
  };
}

function migrateMetricWidgetProps(
  widget: Extract<WidgetPropsEntryV0, { type: 'count' | 'lineChart' | 'topList' }>,
): WidgetPropsEntryV1 {
  if (isLegacyHotspotMetric(widget.props.metric)) {
    return toDeprecatedHotspotProps(widget);
  }
  const metric = narrowNonHotspotMetric(widget.props.metric);
  return { props: { ...widget.props, metric }, type: widget.type } as WidgetPropsEntryV1;
}

/**
 * Pure V0 -> V1 widget `(type, props)` migration for hotspot deprecation.
 *
 * Retires any hotspot-related widget into a `deprecated` entry; active widgets pass through with
 * hotspot-free V1 props. Use this when no layout wrapper (`key`, `position`, `dimensions`) exists.
 */
export function migrateWidgetPropsV0ToV1(widget: WidgetPropsEntryV0): WidgetPropsEntryV1 {
  switch (widget.type) {
    case 'ratingBadge':
      if (isLegacyHotspotMetricKey(widget.props.metricKey)) {
        return toDeprecatedHotspotProps(widget);
      }
      return {
        props: {
          ...widget.props,
          metricKey: widget.props.metricKey as DashboardMetricKeyV1,
        },
        type: 'ratingBadge',
      };

    case 'count':
    case 'lineChart':
    case 'topList':
      return migrateMetricWidgetProps(widget);

    case 'pieChart':
      if (isLegacyHotspotPieChart(widget.props)) {
        return toDeprecatedHotspotProps(widget);
      }
      return {
        props: narrowNonHotspotPieProps(widget.props),
        type: 'pieChart',
      };

    case 'donutChart':
      if (isLegacyHotspotPieChart(widget.props)) {
        return toDeprecatedHotspotProps(widget);
      }
      return {
        props: narrowNonHotspotDonutProps(widget.props),
        type: 'donutChart',
      };
  }
}

/**
 * Pure V0 -> V1 widget instance migration lifted over layout geometry (`key`, `position`,
 * `dimensions`). Retired widgets preserve the full original `WidgetInstanceV0` in `originalWidget`.
 */
export function migrateWidgetV0ToV1(widget: WidgetInstanceV0): WidgetInstanceV1 {
  const migrated = migrateWidgetPropsV0ToV1({
    props: widget.props,
    type: widget.type,
  } as WidgetPropsEntryV0);
  if (migrated.type === 'deprecated') {
    return {
      dimensions: widget.dimensions,
      key: widget.key,
      position: widget.position,
      props: { ...migrated.props, originalWidget: widget },
      type: 'deprecated',
    };
  }
  return {
    dimensions: widget.dimensions,
    key: widget.key,
    position: widget.position,
    ...migrated,
  };
}

/**
 * Resolves whether a looked-up V0 widget is eligible for portfolio breakdown drilldown.
 * When `retireHotspotWidgets` is true, retired hotspot widgets return `undefined` so callers
 * can keep `rawWidget` for existence checks while clearing breakdown eligibility.
 */
export function resolveEligibleDrilldownWidget(
  rawWidget: WidgetInstanceV0 | undefined,
  retireHotspotWidgets: true,
): Exclude<WidgetInstanceV1, { type: 'deprecated' }> | undefined;
export function resolveEligibleDrilldownWidget(
  rawWidget: WidgetInstanceV0 | undefined,
  retireHotspotWidgets: boolean,
): Exclude<WidgetInstanceV1, { type: 'deprecated' }> | WidgetInstanceV0 | undefined;
export function resolveEligibleDrilldownWidget(
  rawWidget: WidgetInstanceV0 | undefined,
  retireHotspotWidgets: boolean,
): Exclude<WidgetInstanceV1, { type: 'deprecated' }> | WidgetInstanceV0 | undefined {
  if (!rawWidget || !retireHotspotWidgets) {
    return rawWidget;
  }
  const migrated = migrateWidgetV0ToV1(rawWidget);
  return migrated.type === 'deprecated' ? undefined : migrated;
}
