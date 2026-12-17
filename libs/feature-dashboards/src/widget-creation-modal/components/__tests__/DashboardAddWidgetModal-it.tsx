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
import {
  CodeScope,
  IssueResolutionStatistic,
  ScaResolutionStatistic,
} from '~shared/types/dashboard-history';
import { SoftwareImpactSeverity, SoftwareQuality } from '~shared/types/clean-code-taxonomy';
import type { CompleteWidgetConfig } from '../../../data/widgets';
import { HistoryRange, LineChartGroupBy } from '../../../data/widgets/line-chart';
import {
  DashboardMetricType,
  RichMetricKey,
  IssueStatus,
  type DashboardMetric,
} from '../../../data/widgets/shared';
import { VisualizationType } from '../../../types/widget-common';
import { DashboardAddWidgetModalMode } from '../DashboardAddWidgetModal';
import { controls, renderConfiguration, selectOption } from './widgetConfigurationTestUtils';

describe('dashboard widget configuration round trips', () => {
  it('saves and reopens New scope and a disabled trend preference, then clamps an unsupported metric', async () => {
    const initialWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.Count,
      metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.coverage },
      scope: CodeScope.Overall,
      showTrendIndicator: true,
    };
    const first = renderConfiguration({ initialWidget, mode: DashboardAddWidgetModalMode.Edit });
    await selectOption(
      first.user,
      controls.scope,
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    await first.user.click(controls.trend.get());
    expect(controls.trend.get()).not.toBeChecked();
    await first.user.click(controls.save.get());
    const saved = { ...initialWidget, scope: CodeScope.New, showTrendIndicator: false };
    expect(first.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(first.onSaveWidget).toHaveBeenCalledWith(saved);
    first.unmount();

    const reopened = renderConfiguration({
      initialWidget: first.onSaveWidget.mock.calls[0][0],
      mode: DashboardAddWidgetModalMode.Edit,
    });
    expect(await controls.scope.find()).toHaveValue(
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    expect(controls.trend.get()).not.toBeChecked();
    await selectOption(reopened.user, controls.metric, 'Comment Lines');
    expect(controls.scope.get()).toBeDisabled();
    expect(controls.scope.get()).toHaveValue(
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.overall_code',
    );
    await reopened.user.click(controls.save.get());
    expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(reopened.onSaveWidget).toHaveBeenCalledWith({
      ...saved,
      metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.comment_lines },
      scope: CodeScope.Overall,
    });
  });

  it('clears and disables a Count trend for New-code issues and saves the normalized configuration', async () => {
    const initialWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.Count,
      metric: {
        type: DashboardMetricType.Rich,
        metricKey: RichMetricKey.Issues,
        measureFilters: {},
      },
      scope: CodeScope.Overall,
      showTrendIndicator: true,
    };
    const modal = renderConfiguration({ initialWidget, mode: DashboardAddWidgetModalMode.Edit });
    expect(await controls.trend.find()).toBeChecked();
    await selectOption(
      modal.user,
      controls.scope,
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    expect(controls.trend.get()).toHaveAttribute('aria-disabled', 'true');
    expect(controls.trend.get()).not.toBeChecked();
    await modal.user.click(controls.save.get());
    expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(modal.onSaveWidget).toHaveBeenCalledWith({
      ...initialWidget,
      scope: CodeScope.New,
      showTrendIndicator: false,
    });
  });

  it('keeps separate Count and Line drafts while switching visualization and saves only the selected draft', async () => {
    const modal = renderConfiguration();
    await selectOption(
      modal.user,
      controls.visualization,
      'dashboard.add_widget_modal.define_widget.visualization.count',
    );
    await selectOption(modal.user, controls.metric, 'Coverage');
    await selectOption(
      modal.user,
      controls.scope,
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    await selectOption(
      modal.user,
      controls.visualization,
      'dashboard.add_widget_modal.define_widget.visualization.line_chart',
    );
    await selectOption(modal.user, controls.metric, 'Coverage');
    expect(controls.scope.get()).toHaveValue(
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.overall_code',
    );
    await selectOption(
      modal.user,
      controls.visualization,
      'dashboard.add_widget_modal.define_widget.visualization.count',
    );
    expect(controls.metric.get()).toHaveValue('Coverage');
    expect(controls.scope.get()).toHaveValue(
      'dashboard.add_widget_modal.apply_filters_section.select.scope.option.new_code',
    );
    await modal.user.click(controls.add.get());
    expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(modal.onSaveWidget).toHaveBeenCalledWith({
      widgetType: VisualizationType.Count,
      metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.coverage },
      scope: CodeScope.New,
      showTrendIndicator: true,
    });
  });
  const specialMetrics: { name: string; label: string; metric: DashboardMetric }[] = [
    {
      name: 'issue density',
      label: 'Issue density',
      metric: {
        type: DashboardMetricType.IssueDensity,
        measureFilters: { impactSeverities: [SoftwareImpactSeverity.High] },
      },
    },
    ...[
      IssueResolutionStatistic.ResolvedIssues,
      IssueResolutionStatistic.MTTR,
      IssueResolutionStatistic.RecentMTTR,
    ].map((statistic) => ({
      name: statistic,
      label:
        statistic === IssueResolutionStatistic.MTTR
          ? 'Issue MTTR'
          : statistic === IssueResolutionStatistic.RecentMTTR
            ? 'Recent issue MTTR'
            : 'Issues closed',
      metric: {
        type: DashboardMetricType.IssueResolution,
        statistic,
        measureFilters: { impactSeverities: [SoftwareImpactSeverity.High] },
      } satisfies DashboardMetric,
    })),
    {
      name: 'eligible SCA MTTR',
      label: 'SCA MTTR',
      metric: {
        type: DashboardMetricType.ScaResolution,
        statistic: ScaResolutionStatistic.ScaMTTR,
        measureFilters: { impactSeverities: [SoftwareImpactSeverity.High] },
      },
    },
  ];

  async function changeAndClearQuality(user: ReturnType<typeof renderConfiguration>['user']) {
    const { quality, severity } = controls;
    await selectOption(user, quality, 'software_quality.MAINTAINABILITY');
    expect(quality.get()).toHaveValue('software_quality.MAINTAINABILITY');
    expect(severity.get()).toHaveValue('severity.LOW');
    await selectOption(
      user,
      quality,
      'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
    );
    expect(severity.get()).toHaveValue('severity.LOW');
  }

  function expectScaQualityAbsent() {
    expect(controls.qualityIncludingHidden.query()).not.toBeInTheDocument();
  }

  const metricScenarios = specialMetrics.flatMap(({ name, label, metric }) => {
    const shared = {
      name,
      label,
      metric,
      qualityAction:
        metric.type === DashboardMetricType.ScaResolution
          ? expectScaQualityAbsent
          : changeAndClearQuality,
      qualityValues:
        metric.type === DashboardMetricType.ScaResolution
          ? []
          : ['dashboard.add_widget_modal.apply_filters_section.software_quality.all'],
      statusControls: metric.type === DashboardMetricType.IssueDensity ? 1 : 0,
    };
    const count: CompleteWidgetConfig = {
      widgetType: VisualizationType.Count,
      metric,
      scope: CodeScope.Overall,
      showTrendIndicator: false,
    };
    const line: CompleteWidgetConfig = {
      widgetType: VisualizationType.LineChart,
      metric,
      scope: CodeScope.Overall,
      groupBy: LineChartGroupBy.None,
      historyRange: HistoryRange.Last3Months,
      showLegend: false,
    };
    return [
      { ...shared, visualization: 'Count', initialWidget: count },
      { ...shared, visualization: 'Line', initialWidget: line },
    ];
  });

  it.each(metricScenarios)(
    'saves and reopens independent severity for $name in $visualization',
    async ({ label, metric, initialWidget, qualityAction, qualityValues, statusControls }) => {
      const { quality, severity } = controls;
      const modal = renderConfiguration({ initialWidget, mode: DashboardAddWidgetModalMode.Edit });
      expect(await severity.find()).toHaveValue('severity.HIGH');
      expect(controls.metric.get()).toHaveValue(label);
      expect(controls.scope.get()).toBeDisabled();
      expect(controls.scope.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.select.scope.option.overall_code',
      );
      await selectOption(modal.user, severity, 'severity.LOW');
      await qualityAction(modal.user);
      expect(controls.statusIncludingHidden.queryAll()).toHaveLength(statusControls);
      await modal.user.click(controls.save.get());
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith({
        ...initialWidget,
        metric: { ...metric, measureFilters: { impactSeverities: [SoftwareImpactSeverity.Low] } },
      });
      const saved = modal.onSaveWidget.mock.calls[0][0];
      modal.unmount();
      const reopened = renderConfiguration({
        initialWidget: saved,
        mode: DashboardAddWidgetModalMode.Edit,
      });
      expect(await severity.find()).toHaveValue('severity.LOW');
      expect(controls.metric.get()).toHaveValue(label);
      expect(controls.scope.get()).toBeDisabled();
      expect(quality.queryAll<HTMLInputElement>().map((input) => input.value)).toEqual(
        qualityValues,
      );
      await selectOption(
        reopened.user,
        severity,
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(reopened.onSaveWidget).toHaveBeenCalledWith({
        ...initialWidget,
        metric: { ...metric, measureFilters: {} },
      });
      reopened.unmount();
      const cleared = renderConfiguration({
        initialWidget: reopened.onSaveWidget.mock.calls[0][0],
        mode: DashboardAddWidgetModalMode.Edit,
      });
      expect(await severity.find()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      expect(controls.metric.get()).toHaveValue(label);
      await cleared.user.click(controls.save.get());
      expect(cleared.onSaveWidget).toHaveBeenCalledWith(reopened.onSaveWidget.mock.calls[0][0]);
    },
  );
  it.each([
    {
      mode: 'MQR',
      isStandardMode: false,
      qualityControl: controls.quality,
      qualityOption: 'software_quality.SECURITY',
      severityOption: 'severity.HIGH',
    },
    {
      mode: 'Standard',
      isStandardMode: true,
      qualityControl: controls.issueType,
      qualityOption: 'issue.type.VULNERABILITY.plural',
      severityOption: 'severity.CRITICAL',
    },
  ])(
    'normalizes dependent Count filters and retains status across save/reopen in $mode',
    async ({ isStandardMode, qualityControl, qualityOption, severityOption }) => {
      const initialWidget: CompleteWidgetConfig = {
        widgetType: VisualizationType.Count,
        metric: {
          type: DashboardMetricType.Rich,
          metricKey: RichMetricKey.Issues,
          measureFilters: { issueStatus: IssueStatus.Accepted },
        },
        scope: CodeScope.Overall,
        showTrendIndicator: false,
      };
      const modal = renderConfiguration(
        { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
        { isStandardMode },
      );
      const { severity: severityControl } = controls;
      expect(controls.severityIncludingHidden.query()).not.toBeInTheDocument();
      await selectOption(modal.user, qualityControl, qualityOption);
      await selectOption(modal.user, severityControl, severityOption);
      expect(qualityControl.get()).toHaveValue(qualityOption);
      expect(severityControl.get()).toHaveValue(severityOption);
      await modal.user.click(controls.save.get());
      const filtered = {
        ...initialWidget,
        metric: {
          ...initialWidget.metric,
          measureFilters: {
            issueStatus: IssueStatus.Accepted,
            impactSoftwareQuality: SoftwareQuality.Security,
            impactSeverities: [SoftwareImpactSeverity.High],
          },
        },
      };
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith(filtered);
      modal.unmount();
      const editing = renderConfiguration(
        {
          initialWidget: modal.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        { isStandardMode },
      );
      expect(await qualityControl.find()).toHaveValue(qualityOption);
      expect(severityControl.get()).toHaveValue(severityOption);
      await selectOption(
        editing.user,
        qualityControl,
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      expect(controls.severityIncludingHidden.query()).not.toBeInTheDocument();
      await editing.user.click(controls.save.get());
      expect(editing.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(editing.onSaveWidget).toHaveBeenCalledWith(initialWidget);
      editing.unmount();
      const cleared = renderConfiguration(
        {
          initialWidget: editing.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        { isStandardMode },
      );
      expect(await qualityControl.find()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      expect(controls.status.get()).toHaveValue('issue.status.ACCEPTED');
      expect(controls.severityIncludingHidden.query()).not.toBeInTheDocument();
      await cleared.user.click(controls.save.get());
      expect(cleared.onSaveWidget).toHaveBeenCalledWith(initialWidget);
    },
  );

  it.each([
    {
      groupBy: LineChartGroupBy.SoftwareQuality,
      option: 'dashboard.line_chart.group_by.software_quality',
      savedFilters: {
        issueStatus: IssueStatus.Accepted,
        impactSeverities: [SoftwareImpactSeverity.High],
      },
    },
    {
      groupBy: LineChartGroupBy.Severity,
      option: 'dashboard.line_chart.group_by.severity',
      savedFilters: {
        issueStatus: IssueStatus.Accepted,
        impactSoftwareQuality: SoftwareQuality.Security,
      },
    },
    {
      groupBy: LineChartGroupBy.Rule,
      option: 'dashboard.line_chart.group_by.rule',
      savedFilters: {
        issueStatus: IssueStatus.Accepted,
        impactSoftwareQuality: SoftwareQuality.Security,
        impactSeverities: [SoftwareImpactSeverity.High],
      },
    },
  ] as const)(
    'saves $groupBy grouping with only its conflicting filter cleared',
    async ({ groupBy, option, savedFilters }) => {
      const filters = {
        issueStatus: IssueStatus.Accepted,
        impactSoftwareQuality: SoftwareQuality.Security,
        impactSeverities: [SoftwareImpactSeverity.High],
      };
      const initialWidget: CompleteWidgetConfig = {
        widgetType: VisualizationType.LineChart,
        metric: {
          type: DashboardMetricType.Rich,
          metricKey: RichMetricKey.Issues,
          measureFilters: filters,
        },
        scope: CodeScope.Overall,
        groupBy: LineChartGroupBy.None,
        historyRange: HistoryRange.Last3Months,
        showLegend: false,
      };
      const modal = renderConfiguration({ initialWidget, mode: DashboardAddWidgetModalMode.Edit });
      await selectOption(modal.user, controls.groupBy, option);
      const expected = {
        ...initialWidget,
        metric: { ...initialWidget.metric, measureFilters: savedFilters },
        groupBy,
        showLegend: true,
      };
      await modal.user.click(controls.save.get());
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith(expected);
      modal.unmount();
      const reopened = renderConfiguration({
        initialWidget: modal.onSaveWidget.mock.calls[0][0],
        mode: DashboardAddWidgetModalMode.Edit,
      });
      expect(await controls.groupBy.find()).toHaveValue(option);
      await selectOption(reopened.user, controls.groupBy, 'dashboard.line_chart.group_by.none');
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(reopened.onSaveWidget).toHaveBeenCalledWith({
        ...expected,
        groupBy: LineChartGroupBy.None,
      });
    },
  );

  it('omits portfolio Scope while preserving the selected metric and trend preference on save', async () => {
    const initialWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.Count,
      metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.coverage },
      scope: CodeScope.Overall,
      showTrendIndicator: true,
    };
    const modal = renderConfiguration(
      { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
      { isPortfolio: true, hideWidgetScopeFilter: true },
    );
    expect(await controls.metric.find()).toHaveValue('Coverage');
    expect(controls.scopeIncludingHidden.query()).not.toBeInTheDocument();
    await modal.user.click(controls.trend.get());
    await modal.user.click(controls.save.get());
    expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
    expect(modal.onSaveWidget).toHaveBeenCalledWith({
      ...initialWidget,
      showTrendIndicator: false,
    });
  });
  it.each([
    { statusForm: 'saved scalar', measureFilters: { issueStatus: IssueStatus.Accepted } },
    { statusForm: 'explicit list', measureFilters: { issueStatuses: [IssueStatus.Accepted] } },
  ])(
    'disables the portfolio Status filter while grouped and re-enables it for None from $statusForm',
    async ({ measureFilters }) => {
      const initialWidget: CompleteWidgetConfig = {
        widgetType: VisualizationType.LineChart,
        metric: {
          type: DashboardMetricType.Rich,
          metricKey: RichMetricKey.Issues,
          measureFilters,
        },
        scope: CodeScope.Overall,
        groupBy: LineChartGroupBy.None,
        historyRange: HistoryRange.Last12Months,
        showLegend: false,
      };
      const options = { isPortfolio: true, hideWidgetScopeFilter: true };
      const { status, timeRange: range, legend } = controls;
      const modal = renderConfiguration(
        { initialWidget, mode: DashboardAddWidgetModalMode.Edit },
        options,
      );
      expect(await status.find()).toHaveValue('issue.status.ACCEPTED');
      expect(status.get()).toBeEnabled();
      await selectOption(
        modal.user,
        controls.timeRange,
        'dashboard.add_widget_modal.apply_filters_section.select.time_range.option.last_6_months',
      );
      await selectOption(modal.user, controls.groupBy, 'dashboard.line_chart.group_by.status');
      expect(status.get()).toBeDisabled();
      expect(status.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      expect(legend.get()).toBeChecked();
      await modal.user.click(legend.get());
      await modal.user.click(controls.save.get());
      const grouped = {
        ...initialWidget,
        metric: { ...initialWidget.metric, measureFilters: {} },
        groupBy: LineChartGroupBy.Status,
        historyRange: HistoryRange.Last6Months,
        showLegend: false,
      };
      expect(modal.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(modal.onSaveWidget).toHaveBeenCalledWith(grouped);
      modal.unmount();

      const reopened = renderConfiguration(
        {
          initialWidget: modal.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        options,
      );
      expect(await status.find()).toBeDisabled();
      expect(range.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.select.time_range.option.last_6_months',
      );
      expect(legend.get()).not.toBeChecked();
      expect(controls.scopeIncludingHidden.query()).not.toBeInTheDocument();
      await selectOption(reopened.user, controls.groupBy, 'dashboard.line_chart.group_by.none');
      expect(status.get()).toBeEnabled();
      expect(status.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.software_quality.all',
      );
      await selectOption(reopened.user, controls.status, 'issue.status.ACCEPTED');
      await reopened.user.click(controls.save.get());
      expect(reopened.onSaveWidget).toHaveBeenCalledTimes(1);
      expect(reopened.onSaveWidget).toHaveBeenCalledWith({
        ...initialWidget,
        metric: { ...initialWidget.metric, measureFilters: { issueStatus: IssueStatus.Accepted } },
        historyRange: HistoryRange.Last6Months,
      });
      reopened.unmount();
      const ungrouped = renderConfiguration(
        {
          initialWidget: reopened.onSaveWidget.mock.calls[0][0],
          mode: DashboardAddWidgetModalMode.Edit,
        },
        options,
      );
      expect(await status.find()).toBeEnabled();
      expect(status.get()).toHaveValue('issue.status.ACCEPTED');
      expect(range.get()).toHaveValue(
        'dashboard.add_widget_modal.apply_filters_section.select.time_range.option.last_6_months',
      );
      expect(legend.get()).not.toBeChecked();
      expect(controls.groupBy.get()).toHaveValue('dashboard.line_chart.group_by.none');
      expect(controls.scopeIncludingHidden.query()).not.toBeInTheDocument();
      ungrouped.unmount();
    },
  );
});
