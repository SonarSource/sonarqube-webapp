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

import type { IntlShape } from 'react-intl';
import { MetricKey } from '~shared/types/metrics';
import { PIE_ISSUE_FILTER_TO_SOFTWARE_QUALITY } from '../../components/pie-chart/pieChartFilterLineSegments';
import { getMeasureFilterTitle } from '../../components/widget-header/widgetHeaderText';
import { DashboardMetricType, IssueFilter, IssueSlice } from '../../data/schema/common';
import type { WidgetPropsEntryV0 } from '../../data/schema/migrations/v0-to-v1';
import { isLegacyHotspotPieFilter } from '../../data/schema/migrations/v0-to-v1/hotspots';
import {
  HotspotFilterV0,
  HotspotSliceV0,
  PieChartMetricV0,
  type DashboardMetricV0,
  type DonutChartPropsV0,
  type PieChartFilterV0,
  type PieChartPropsV0,
  type PieChartSliceV0,
} from '../../data/schema/v0';
import { TopListRankBy, type TopListRankByValue } from '../../types/widget-common';
import { getIssueFilterTypeValueMessageId } from '../../widget-creation-modal/utils/issueFilterPresentation';

export interface DeprecatedHotspotTitleContext {
  formatMessage: IntlShape['formatMessage'];
  getLocalizedMetricName: (metric: { key: string }, short?: boolean) => string;
  isStandardMode?: boolean;
  layoutDomain: 'portfolio' | 'project';
}

const PIE_METRIC_MESSAGE_IDS: Record<PieChartMetricV0, string> = {
  issueCount: 'dashboard.pie_chart.header.metric.issue_count',
  hotspotCount: 'dashboard.pie_chart.header.metric.hotspot_count',
  lineCount: 'dashboard.pie_chart.header.metric.line_count',
  projectCount: 'dashboard.pie_chart.header.metric.project_count',
};

const HOTSPOT_PIE_FILTER_MESSAGE_IDS: Record<HotspotFilterV0, string> = {
  fixed: 'hotspot.filters.status.FIXED',
  safe: 'hotspot.filters.status.SAFE',
  toReview: 'hotspot.filters.status.TO_REVIEW',
};

const PIE_SLICE_MESSAGE_IDS: Record<PieChartSliceV0, string> = {
  reviewPriority: 'dashboard.pie_chart.header.slice.review_priority',
  reviewStatus: 'dashboard.pie_chart.header.slice.review_status',
  securityCategory: 'dashboard.pie_chart.header.slice.security_category',
  impactSoftwareQualities: 'dashboard.pie_chart.header.slice.impact_software_qualities',
  impactSeverities: 'dashboard.pie_chart.header.slice.impact_severities',
  cleanCodeAttributeCategories: 'dashboard.pie_chart.header.slice.clean_code_attribute_categories',
  issueStatuses: 'dashboard.pie_chart.header.slice.issue_statuses',
  languages: 'dashboard.pie_chart.header.slice.languages',
  rules: 'dashboard.pie_chart.header.slice.rules',
  language: 'dashboard.pie_chart.header.slice.language',
  coverage: 'dashboard.pie_chart.header.slice.coverage',
  duplications: 'dashboard.pie_chart.header.slice.duplications',
  status: 'dashboard.pie_chart.header.slice.project_status',
};

function formatMetricTitle(
  metric: DashboardMetricV0,
  context: DeprecatedHotspotTitleContext,
  overTime = false,
): string {
  const metricKey =
    metric.type === DashboardMetricType.Raw ? metric.metricKey : MetricKey.security_hotspots;
  const title = context.getLocalizedMetricName({ key: metricKey }, true);
  return overTime
    ? context.formatMessage({ id: 'dashboard.widget.title.over_time' }, { title })
    : title;
}

function isIssueFilter(filter: PieChartFilterV0): filter is IssueFilter {
  return filter !== '' && !isLegacyHotspotPieFilter(filter);
}

function resolvePieFilterMessageId(
  filter: PieChartFilterV0,
  isStandardMode: boolean,
): string | undefined {
  if (!filter) {
    return undefined;
  }
  if (isIssueFilter(filter)) {
    return getIssueFilterTypeValueMessageId(
      PIE_ISSUE_FILTER_TO_SOFTWARE_QUALITY[filter],
      isStandardMode,
    );
  }
  return HOTSPOT_PIE_FILTER_MESSAGE_IDS[filter];
}

const RANK_BY_TITLE_MESSAGE_IDS: Record<TopListRankByValue, string> = {
  [TopListRankBy.Rule]: 'dashboard.top_list.title.rank_by.rule',
};

function formatPieChartTitle(
  props: PieChartPropsV0 | DonutChartPropsV0,
  context: DeprecatedHotspotTitleContext,
): string {
  const isStandardMode = context.isStandardMode === true;
  const sliceForTitle: PieChartSliceV0 =
    context.layoutDomain === 'portfolio' &&
    props.metric === PieChartMetricV0.HotspotCount &&
    props.slice === HotspotSliceV0.SecurityCategory
      ? IssueSlice.Rules
      : props.slice;
  const filterMessageId = resolvePieFilterMessageId(props.filter, isStandardMode);
  const sliceMessageId =
    isStandardMode && sliceForTitle === IssueSlice.ImpactSoftwareQualities
      ? 'issues.facet.types'
      : PIE_SLICE_MESSAGE_IDS[sliceForTitle];

  const parts = [
    ...(filterMessageId ? [context.formatMessage({ id: filterMessageId })] : []),
    context.formatMessage({ id: PIE_METRIC_MESSAGE_IDS[props.metric] }),
    context.formatMessage({ id: 'dashboard.pie_chart.header.join_by' }),
    context.formatMessage({ id: sliceMessageId }),
  ];

  return parts.join(' ');
}

function formatTopListTitle(
  props: Extract<WidgetPropsEntryV0, { type: 'topList' }>['props'],
  context: DeprecatedHotspotTitleContext,
): string {
  const measureFilters =
    props.metric.type === DashboardMetricType.Rich ? props.metric.measureFilters : undefined;
  const metric = [
    getMeasureFilterTitle(context.formatMessage, measureFilters, context.isStandardMode === true),
    formatMetricTitle(props.metric, context),
  ]
    .filter(Boolean)
    .join(' ');

  return context.formatMessage(
    { id: 'dashboard.top_list.widget_title' },
    {
      limit: props.limit,
      metric,
      rankBy: context.formatMessage({ id: RANK_BY_TITLE_MESSAGE_IDS[props.rankBy] }),
    },
  );
}

/** Formats the localized legacy widget title for a retired V0 hotspot widget. */
export function formatDeprecatedHotspotTitle(
  widget: WidgetPropsEntryV0,
  context: DeprecatedHotspotTitleContext,
): string {
  switch (widget.type) {
    case 'count':
      return formatMetricTitle(widget.props.metric, context);
    case 'lineChart':
      return formatMetricTitle(widget.props.metric, context, true);
    case 'ratingBadge':
      return context.getLocalizedMetricName({ key: widget.props.metricKey }, true);
    case 'pieChart':
    case 'donutChart':
      return formatPieChartTitle(widget.props, context);
    case 'topList':
      return formatTopListTitle(widget.props, context);
  }
}
