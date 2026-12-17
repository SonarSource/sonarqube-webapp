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

import type { ComponentProps } from 'react';
import { byRole, type ReactTestingQuery } from '~shared/helpers/testSelector';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { MetricKey } from '~shared/types/metrics';
import { IssueResolutionStatistic } from '~shared/types/dashboard-history';
import { projectDashboardSupportsNewCodeScopeForVisualization } from '../../../utils/projectWidgetData';
import { isPortfolioDashboardRatingBadgeBreakdownMetricKey } from '../../../utils/portfolioRatingBadgeBreakdown';
import type { CompleteWidgetConfig } from '../../../data/widgets';
import {
  ISSUE_DENSITY_METRIC_OPTION_VALUE,
  SCA_MTTR_METRIC_OPTION_VALUE,
  type WidgetMetricPickerOptions,
} from '../../../types/widget-common';
import { DashboardAddWidgetModal, DashboardAddWidgetModalMode } from '../DashboardAddWidgetModal';
import { DashboardWidgetOptions } from '../DashboardWidgetOptions';
import { createTestAccordion } from './accordionTestUtils';

// Keep chart painting out of these control → reducer → saved configuration tests.
const emptyWidget = () => null;
const widgetMap = {
  count: emptyWidget,
  lineChart: emptyWidget,
  pieChart: emptyWidget,
  donutChart: emptyWidget,
  ratingBadge: emptyWidget,
  topList: emptyWidget,
  deprecated: emptyWidget,
};

const controlLabels = {
  visualization: 'dashboard.add_widget_modal.define_widget.visualization',
  metric: 'dashboard.add_widget_modal.define_widget.metric',
  scope: 'dashboard.add_widget_modal.apply_filters_section.select.scope.label',
  status: 'dashboard.add_widget_modal.apply_filters_section.select.status.label',
  quality: 'dashboard.add_widget_modal.apply_filters_section.select.software_quality.label',
  issueType: 'issues.facet.types',
  severity: 'dashboard.add_widget_modal.apply_filters_section.select.severity.label',
  groupBy: 'dashboard.add_widget_modal.define_widget.group_by',
  sliceBy: 'dashboard.add_widget_modal.define_widget.slice_by',
  pieFilter: 'dashboard.add_widget_modal.apply_filters_section.pie_filter.label',
  timeRange: 'dashboard.add_widget_modal.apply_filters_section.select.time_range.label',
  legend: 'dashboard.add_widget_modal.customize_visualization.checkbox.show_legend',
  breakdown: 'dashboard.add_widget_modal.customize_visualization.checkbox.show_breakdown.header',
};

export const controls = {
  visualization: byRole('combobox', { name: controlLabels.visualization }),
  metric: byRole('combobox', { name: controlLabels.metric }),
  scope: byRole('combobox', { name: controlLabels.scope }),
  scopeIncludingHidden: byRole('combobox', { name: controlLabels.scope, hidden: true }),
  status: byRole('combobox', { name: controlLabels.status }),
  statusIncludingHidden: byRole('combobox', { name: controlLabels.status, hidden: true }),
  quality: byRole('combobox', { name: controlLabels.quality }),
  qualityIncludingHidden: byRole('combobox', { name: controlLabels.quality, hidden: true }),
  issueType: byRole('combobox', { name: controlLabels.issueType }),
  severity: byRole('combobox', { name: controlLabels.severity }),
  severityIncludingHidden: byRole('combobox', { name: controlLabels.severity, hidden: true }),
  groupBy: byRole('combobox', { name: controlLabels.groupBy }),
  sliceBy: byRole('combobox', { name: controlLabels.sliceBy }),
  pieFilter: byRole('combobox', { name: controlLabels.pieFilter }),
  timeRange: byRole('combobox', { name: controlLabels.timeRange }),
  legend: byRole('checkbox', { name: controlLabels.legend }),
  legendIncludingHidden: byRole('checkbox', { name: controlLabels.legend, hidden: true }),
  breakdown: byRole('checkbox', { name: controlLabels.breakdown }),
  trend: byRole('checkbox', {
    name: 'dashboard.add_widget_modal.customize_visualization.checkbox.show_trend_indicator',
  }),
  save: byRole('button', { name: 'dashboard.edit_widget_modal.save' }),
  add: byRole('button', { name: 'dashboard.add_widget_modal.add_to_dashboard' }),
};

export function renderConfiguration(
  props: Partial<ComponentProps<typeof DashboardAddWidgetModal>> = {},
  {
    isPortfolio = false,
    ...pickerOverrides
  }: Partial<WidgetMetricPickerOptions> & { isPortfolio?: boolean } = {},
) {
  const Accordion = createTestAccordion();
  const options: WidgetMetricPickerOptions = {
    countMetrics: [
      {
        group: 'Metrics',
        items: [
          { label: 'Coverage', value: MetricKey.coverage },
          { label: 'Comment Lines', value: MetricKey.comment_lines },
          { label: 'Issue count', value: MetricKey.violations },
          { label: 'Issue density', value: ISSUE_DENSITY_METRIC_OPTION_VALUE },
          { label: 'Issue MTTR', value: IssueResolutionStatistic.MTTR },
          { label: 'Recent issue MTTR', value: IssueResolutionStatistic.RecentMTTR },
          { label: 'Issues closed', value: IssueResolutionStatistic.ResolvedIssues },
          { label: 'SCA MTTR', value: SCA_MTTR_METRIC_OPTION_VALUE },
        ],
      },
    ],
    ratingBadgeMetrics: [
      {
        group: 'Metrics',
        items: [
          { label: 'Reliability rating', value: MetricKey.reliability_rating },
          { label: 'SCA rating', value: MetricKey.sca_rating_any_issue },
          { label: 'Quality gate', value: MetricKey.alert_status },
        ],
      },
    ],
    supportsNewCodeScopeForMetric: isPortfolio
      ? () => false
      : projectDashboardSupportsNewCodeScopeForVisualization,
    ...pickerOverrides,
  };
  const onSaveWidget: jest.MockedFunction<(config: CompleteWidgetConfig) => void> = jest.fn();
  const onOpenChange = jest.fn();
  const result = renderWithRouter(
    <DashboardAddWidgetModal
      isOpen
      metricPickerOptions={options}
      mode={DashboardAddWidgetModalMode.Add}
      onOpenChange={onOpenChange}
      onSaveWidget={onSaveWidget}
      reducerOptions={{
        isPortfolioWidgetConfigurator: isPortfolio,
        supportsNewCodeScopeForMetric: options.supportsNewCodeScopeForMetric,
      }}
      renderOptions={({ dispatch, isEditMode, metricPickerOptions: picker, state }) => (
        <DashboardWidgetOptions
          accordion={Accordion}
          accordionState={{
            defineWidgetAccordionOpen: true,
            applyFiltersAccordionOpen: true,
            customizeVisualizationAccordionOpen: true,
            setDefineWidgetAccordionOpen: jest.fn(),
            setApplyFiltersAccordionOpen: jest.fn(),
            setCustomizeVisualizationAccordionOpen: jest.fn(),
          }}
          defaultDefineWidgetDocumentationUrl="https://docs.example.com/widgets"
          dispatch={dispatch}
          isEditMode={isEditMode}
          isPortfolioPieChartConfigurator={isPortfolio}
          isPortfolioWidgetConfigurator={isPortfolio}
          isRatingBadgeBreakdownEligibleForMetric={
            isPortfolio ? isPortfolioDashboardRatingBadgeBreakdownMetricKey : () => false
          }
          metricPickerOptions={picker}
          state={state}
        />
      )}
      retireHotspotWidgets
      widgetBodyMap={widgetMap}
      widgetHeaderMap={widgetMap}
      {...props}
    />,
  );
  return { ...result, onSaveWidget, onOpenChange };
}

export async function selectOption(
  user: ReturnType<typeof renderConfiguration>['user'],
  control: ReactTestingQuery,
  option: string,
) {
  await user.click(await control.find());
  await user.click(await byRole('option', { name: option }).find());
}
