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

import { byText } from '~shared/helpers/testSelector';
import { MetricKey } from '~shared/types/metrics';
import { CodeScope } from '~shared/types/dashboard-history';
import type { CompleteWidgetConfig } from '../../../data/widgets';
import { IssueStatus } from '../../../data/widgets/shared';
import {
  PieChartMetric,
  PieChartLineSlice,
  PieChartIssueSlice,
  PieChartIssueFilter,
} from '../../../types/dashboard-widget';
import { PieChartPastry } from '../../../types/visualization';
import { VisualizationType } from '../../../types/widget-common';
import { DashboardAddWidgetModalMode } from '../DashboardAddWidgetModal';
import { controls, renderConfiguration, selectOption } from './widgetConfigurationTestUtils';

describe('dashboard Pie and Badge configuration round trips', () => {
  it.each([
    { label: 'Reliability rating', metricKey: MetricKey.reliability_rating },
    { label: 'SCA rating', metricKey: MetricKey.sca_rating_any_issue },
  ])(
    'restores New rating scope and returns to Overall for $label',
    async ({ label, metricKey }) => {
      const initialWidget: CompleteWidgetConfig = {
        widgetType: VisualizationType.RatingBadge,
        metricKey,
        scope: CodeScope.Overall,
        showBreakdown: false,
      };
      const modal = renderConfiguration({ initialWidget, mode: DashboardAddWidgetModalMode.Edit });
      expect(await controls.metric.find()).toHaveValue(label);
      expect(controls.scope.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.select.scope.option.overall_code',
      );
      await selectOption(
        modal.user,
        controls.scope,
        'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
      );
      await modal.user.click(controls.save.get());
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith({ ...initialWidget, scope: CodeScope.New });
      modal.unmount();

      const reopened = renderConfiguration({
        initialWidget: modal.onSaveWidget.mock.calls[0][0],
        mode: DashboardAddWidgetModalMode.Edit,
      });
      expect(await controls.metric.find()).toHaveValue(label);
      expect(controls.scope.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
      );
      await selectOption(
        reopened.user,
        controls.scope,
        'dashboard.add_widget_modal.apply_filters_section.select.scope.option.overall_code',
      );
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(reopened.onSaveWidget).toHaveBeenCalledWith(initialWidget);
    },
  );

  it('clamps a New rating to Quality gate and round-trips the default-off breakdown', async () => {
    const modal = renderConfiguration();
    const { breakdown, scopeIncludingHidden } = controls;
    await selectOption(
      modal.user,
      controls.visualization,
      'dashboard.add_widget_modal.define_widget.visualization.rating_badge',
    );
    await selectOption(modal.user, controls.metric, 'Reliability rating');
    await selectOption(
      modal.user,
      controls.scope,
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    expect(controls.scope.get()).toHaveValue(
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    await selectOption(modal.user, controls.metric, 'Quality gate');
    expect(scopeIncludingHidden.query()).not.toBeInTheDocument();
    expect(await breakdown.find()).not.toBeChecked();
    await modal.user.click(controls.add.get());
    const expected: CompleteWidgetConfig = {
      widgetType: VisualizationType.RatingBadge,
      metricKey: MetricKey.alert_status,
      scope: CodeScope.Overall,
      showBreakdown: false,
    };
    expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(modal.onSaveWidget).toHaveBeenCalledWith(expected);
    modal.unmount();

    const reopened = renderConfiguration({
      initialWidget: modal.onSaveWidget.mock.calls[0][0],
      mode: DashboardAddWidgetModalMode.Edit,
    });
    expect(await controls.metric.find()).toHaveValue('Quality gate');
    expect(scopeIncludingHidden.query()).not.toBeInTheDocument();
    expect(breakdown.get()).not.toBeChecked();
    await reopened.user.click(breakdown.get());
    expect(breakdown.get()).toBeChecked();
    await reopened.user.click(controls.save.get());
    expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(reopened.onSaveWidget).toHaveBeenCalledWith({ ...expected, showBreakdown: true });
    reopened.unmount();

    const enabled = renderConfiguration({
      initialWidget: reopened.onSaveWidget.mock.calls[0][0],
      mode: DashboardAddWidgetModalMode.Edit,
    });
    expect(await breakdown.find()).toBeChecked();
    await enabled.user.click(breakdown.get());
    await enabled.user.click(controls.save.get());
    expect(enabled.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(enabled.onSaveWidget).toHaveBeenCalledWith(expected);
  });

  it('retains slice and legend settings when switching Pie and Donut, then saves and reopens the current visualization', async () => {
    const modal = renderConfiguration();
    const {
      visualization: visualizationControl,
      metric: metricControl,
      sliceBy: sliceControl,
      legend,
    } = controls;
    await selectOption(
      modal.user,
      visualizationControl,
      'dashboard.add_widget_modal.define_widget.visualization.pie_chart',
    );
    expect(controls.visualization.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.visualization.pie_chart',
    );
    await selectOption(
      modal.user,
      metricControl,
      'dashboard.add_widget_modal.define_widget.metric.line_count',
    );
    await selectOption(
      modal.user,
      sliceControl,
      'dashboard.add_widget_modal.define_widget.slice.by_coverage',
    );
    expect(legend.get()).toBeChecked();
    await modal.user.click(legend.get());
    await selectOption(
      modal.user,
      visualizationControl,
      'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
    );
    expect(controls.visualization.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
    );
    expect(controls.metric.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.metric.line_count',
    );
    expect(sliceControl.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.slice.by_coverage',
    );
    expect(legend.get()).not.toBeChecked();
    await selectOption(
      modal.user,
      sliceControl,
      'dashboard.add_widget_modal.define_widget.slice.by_duplications',
    );
    await selectOption(
      modal.user,
      visualizationControl,
      'dashboard.add_widget_modal.define_widget.visualization.pie_chart',
    );
    expect(controls.visualization.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.visualization.pie_chart',
    );
    expect(sliceControl.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.slice.by_duplications',
    );
    expect(legend.get()).not.toBeChecked();
    await selectOption(
      modal.user,
      visualizationControl,
      'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
    );
    expect(controls.visualization.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
    );
    await modal.user.click(controls.add.get());
    const expected: CompleteWidgetConfig = {
      widgetType: VisualizationType.DonutChart,
      metric: PieChartMetric.LineCount,
      slice: PieChartLineSlice.Duplications,
      scope: CodeScope.Overall,
      filter: '',
      showLegend: false,
      pastry: PieChartPastry.Donut,
    };
    expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(modal.onSaveWidget).toHaveBeenCalledWith(expected);
    modal.unmount();
    const reopened = renderConfiguration({
      initialWidget: modal.onSaveWidget.mock.calls[0][0],
      mode: DashboardAddWidgetModalMode.Edit,
    });
    expect(await controls.visualization.find()).toBeDisabled();
    expect(controls.visualization.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
    );
    expect(sliceControl.get()).toHaveValue(
      'dashboard.add_widget_modal.define_widget.slice.by_duplications',
    );
    expect(legend.get()).not.toBeChecked();
    await reopened.user.click(controls.save.get());
    expect(reopened.onSaveWidget).toHaveBeenCalledWith(expected);
  });
  it.each([
    {
      context: 'project Pie MQR',
      visualization: { widgetType: VisualizationType.PieChart },
      isPortfolio: false,
      isStandardMode: false,
      filterOption: 'dashboard.add_widget_modal.apply_filters.pie_filter.security_issues',
      qualitySlice: 'dashboard.add_widget_modal.define_widget.slice.by_software_quality',
    },
    {
      context: 'project Pie Standard',
      visualization: { widgetType: VisualizationType.PieChart },
      isPortfolio: false,
      isStandardMode: true,
      filterOption: 'issue.type.VULNERABILITY.plural',
      qualitySlice: 'dashboard.add_widget_modal.define_widget.slice.by_type',
    },
    {
      context: 'portfolio Donut MQR',
      visualization: { widgetType: VisualizationType.DonutChart, pastry: PieChartPastry.Donut },
      isPortfolio: true,
      isStandardMode: false,
      filterOption: 'dashboard.add_widget_modal.apply_filters.pie_filter.security_issues',
      qualitySlice: 'dashboard.add_widget_modal.define_widget.slice.by_software_quality',
    },
    {
      context: 'portfolio Donut Standard',
      visualization: { widgetType: VisualizationType.DonutChart, pastry: PieChartPastry.Donut },
      isPortfolio: true,
      isStandardMode: true,
      filterOption: 'issue.type.VULNERABILITY.plural',
      qualitySlice: 'dashboard.add_widget_modal.define_widget.slice.by_type',
    },
  ] as const)(
    'saves and clears the canonical quality filter in $context',
    async ({ visualization, isPortfolio, isStandardMode, filterOption, qualitySlice }) => {
      const initialWidget: CompleteWidgetConfig = {
        ...visualization,
        metric: PieChartMetric.IssueCount,
        slice: PieChartIssueSlice.ImpactSeverities,
        scope: CodeScope.Overall,
        filter: '',
        issueStatuses: [IssueStatus.Accepted],
        showLegend: true,
      };
      const options = { isPortfolio, isStandardMode, hideWidgetScopeFilter: isPortfolio };
      const { pieFilter: filter, status, legend } = controls;
      const modal = renderConfiguration(
        { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
        options,
      );
      expect(await status.find()).toHaveValue('issue.status.ACCEPTED');
      expect(legend.get()).toBeChecked();
      await selectOption(modal.user, controls.pieFilter, filterOption);
      await modal.user.click(legend.get());
      await modal.user.click(controls.save.get());
      const filtered = {
        ...initialWidget,
        filter: PieChartIssueFilter.Security,
        showLegend: false,
      };
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith(filtered);
      modal.unmount();

      const editing = renderConfiguration(
        {
          initialWidget: modal.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        options,
      );
      expect(await filter.find()).toHaveValue(filterOption);
      expect(status.get()).toHaveValue('issue.status.ACCEPTED');
      expect(legend.get()).not.toBeChecked();
      await selectOption(editing.user, controls.sliceBy, qualitySlice);
      expect(filter.get()).toBeDisabled();
      expect(filter.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters.pie_filter.all_issues',
      );
      await editing.user.click(controls.save.get());
      const cleared = {
        ...filtered,
        filter: '',
        slice: PieChartIssueSlice.ImpactSoftwareQualities,
      };
      expect(editing.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(editing.onSaveWidget).toHaveBeenCalledWith(cleared);
      editing.unmount();

      const reopened = renderConfiguration(
        {
          initialWidget: editing.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        options,
      );
      expect(await filter.find()).toBeDisabled();
      expect(filter.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters.pie_filter.all_issues',
      );
      expect(status.get()).toHaveValue('issue.status.ACCEPTED');
      expect(legend.get()).not.toBeChecked();
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledWith(cleared);
    },
  );

  it.each([
    {
      label: 'Standard Reliability',
      metricKey: MetricKey.reliability_rating,
      isStandardMode: true,
    },
    { label: 'Releasability', metricKey: MetricKey.releasability_rating, isStandardMode: false },
    { label: 'Eligible SCA', metricKey: MetricKey.sca_rating_any_issue, isStandardMode: false },
  ])(
    'saves and reopens the eligible portfolio $label legend',
    async ({ label, metricKey, isStandardMode }) => {
      const initialWidget: CompleteWidgetConfig = {
        widgetType: VisualizationType.RatingBadge,
        metricKey,
        scope: CodeScope.Overall,
        showBreakdown: false,
      };
      const options = {
        isPortfolio: true,
        isStandardMode,
        hideWidgetScopeFilter: true,
        ratingBadgeMetrics: [{ group: 'Metrics', items: [{ label, value: metricKey }] }],
      };
      const { legend, scopeIncludingHidden: scope } = controls;
      const modal = renderConfiguration(
        { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
        options,
      );
      expect(await controls.metric.find()).toHaveValue(label);
      expect(scope.query()).not.toBeInTheDocument();
      expect(legend.get()).not.toBeChecked();
      await modal.user.click(legend.get());
      await modal.user.click(controls.save.get());
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith({ ...initialWidget, showBreakdown: true });
      modal.unmount();

      const reopened = renderConfiguration(
        {
          initialWidget: modal.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        options,
      );
      expect(await legend.find()).toBeChecked();
      expect(scope.query()).not.toBeInTheDocument();
      await reopened.user.click(legend.get());
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(reopened.onSaveWidget).toHaveBeenCalledWith(initialWidget);
    },
  );

  it('omits the ineligible MQR portfolio Reliability legend with loaded metric information', async () => {
    const initialWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.RatingBadge,
      metricKey: MetricKey.software_quality_reliability_rating,
      scope: CodeScope.Overall,
      showBreakdown: false,
    };
    const modal = renderConfiguration(
      { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
      {
        isPortfolio: true,
        isStandardMode: false,
        hideWidgetScopeFilter: true,
        ratingBadgeMetrics: [
          {
            group: 'Metrics',
            items: [
              { label: 'MQR Reliability', value: MetricKey.software_quality_reliability_rating },
            ],
          },
        ],
      },
    );
    expect(await controls.metric.find()).toHaveValue('MQR Reliability');
    expect(
      byText('dashboard.add_widget_modal.customize_visualization.rating_badge_info').get(),
    ).toBeInTheDocument();
    expect(controls.legendIncludingHidden.query()).not.toBeInTheDocument();
    expect(controls.scopeIncludingHidden.query()).not.toBeInTheDocument();
    await modal.user.click(controls.save.get());
    expect(modal.onSaveWidget).toHaveBeenCalledWith(initialWidget);
  });
});
