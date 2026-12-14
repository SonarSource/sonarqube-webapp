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

import { screen } from '@testing-library/react';
import { createIntl } from 'react-intl';
import { safeParse } from 'valibot';
import type {
  WidgetBodyMap,
  WidgetHeaderMap,
} from '~feature-dashboards/dashboard-layout/logic/types';
import { projectDashboardWidgetPropsSchemaByType } from '~feature-dashboards/data/widgets';
import {
  PieChartIssueSlice,
  PieChartLineSlice,
  PieChartMetric,
  type ProjectDashboardWidgetV1PropMap,
} from '~feature-dashboards/types/dashboard-widget';
import { PieChartPastry } from '~feature-dashboards/types/visualization';
import { IssueStatus } from '~feature-dashboards/data/widgets/shared';
import { CodeScope } from '~shared/types/dashboard-history';
import {
  VisualizationType,
  type DashboardWidgetType,
} from '~feature-dashboards/types/widget-common';
import {
  DashboardAddWidgetModal,
  DashboardAddWidgetModalMode,
} from '~feature-dashboards/widget-creation-modal/components/DashboardAddWidgetModal';
import {
  getWidgetCreationMatrix,
  getWidgetTypeCounts,
} from '~feature-dashboards/widget-creation-modal/state/__tests__/widgetCreationMatrix';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { MetricKey } from '~shared/types/metrics';
import { ProjectWidgetOptions } from '../ProjectWidgetOptions';
import { getSqsProjectWidgetMetricPickerOptions } from '../projectWidgetMetricPickerOptions';

describe.each([false, true])('project widget creation matrix with SCA %s', (isScaEnabled) => {
  it('serializes every configuration reachable from the picker', () => {
    const configs = getWidgetCreationMatrix({
      isRatingBadgeBreakdownEligibleForMetric: () => false,
      metricPickerOptions: getSqsProjectWidgetMetricPickerOptions(
        createIntl({ locale: 'en' }),
        isScaEnabled,
      ),
    });

    expect(configs).not.toHaveLength(0);
    const widgetTypeCounts = getWidgetTypeCounts(configs);
    for (const widgetType of Object.values(VisualizationType) as DashboardWidgetType[]) {
      expect(widgetTypeCounts[widgetType]).toBeGreaterThan(0);
    }

    for (const { widgetType, ...props } of configs) {
      expect(safeParse(projectDashboardWidgetPropsSchemaByType[widgetType], props).success).toBe(
        true,
      );
    }
  });
});

describe('project widget creation modal', () => {
  const widgetBodyMap: WidgetBodyMap<ProjectDashboardWidgetV1PropMap> = {
    count: () => null,
    deprecated: () => null,
    donutChart: () => null,
    lineChart: () => null,
    pieChart: () => null,
    ratingBadge: () => null,
    topList: () => null,
  };
  const widgetHeaderMap: WidgetHeaderMap<ProjectDashboardWidgetV1PropMap> = widgetBodyMap;

  function setup(isStandardMode = false) {
    const metricPickerOptions = getSqsProjectWidgetMetricPickerOptions(
      createIntl({ locale: 'en' }),
      false,
      isStandardMode,
    );
    const onSaveWidget = jest.fn();
    const { user } = renderWithRouter(
      <DashboardAddWidgetModal
        isOpen
        metricPickerOptions={metricPickerOptions}
        mode={DashboardAddWidgetModalMode.Add}
        onOpenChange={jest.fn()}
        onSaveWidget={onSaveWidget}
        reducerOptions={{
          supportsNewCodeScopeForMetric: metricPickerOptions.supportsNewCodeScopeForMetric,
          supportsNewCodeScopeForPieChart: metricPickerOptions.supportsNewCodeScopeForPieChart,
          supportsPieChartSlice: metricPickerOptions.supportsPieChartSlice,
        }}
        renderOptions={({ dispatch, isEditMode, metricPickerOptions: options, state }) => (
          <ProjectWidgetOptions
            dispatch={dispatch}
            isEditMode={isEditMode}
            metricPickerOptions={options}
            state={state}
          />
        )}
        retireHotspotWidgets
        widgetBodyMap={widgetBodyMap}
        widgetHeaderMap={widgetHeaderMap}
      />,
    );

    async function selectOption(label: string, name: string) {
      await user.click(screen.getByRole('combobox', { name: label }));
      await user.click(await screen.findByRole('option', { name }));
    }

    return { user, metricPickerOptions, onSaveWidget, selectOption };
  }

  it('creates a count widget selected from the project picker', async () => {
    const { user, metricPickerOptions, onSaveWidget } = setup();
    const coverageOption = metricPickerOptions.countMetrics
      .flatMap(({ items }) => items)
      .find(({ value }) => value === MetricKey.coverage);
    expect(coverageOption).toBeDefined();

    await user.click(
      screen.getByRole('combobox', {
        name: 'dashboard.add_widget_modal.define_widget.visualization',
      }),
    );
    await user.click(
      await screen.findByRole('option', {
        name: 'dashboard.add_widget_modal.define_widget.visualization.count',
      }),
    );
    await user.click(
      screen.getByRole('combobox', { name: 'dashboard.add_widget_modal.define_widget.metric' }),
    );
    await user.click(await screen.findByRole('option', { name: coverageOption?.label }));
    await user.click(
      screen.getByRole('button', { name: 'dashboard.add_widget_modal.add_to_dashboard' }),
    );

    expect(onSaveWidget).toHaveBeenCalledWith(
      expect.objectContaining({
        metric: { metricKey: MetricKey.coverage, type: 'raw' },
        widgetType: VisualizationType.Count,
      }),
    );
  });

  it.each([
    { isStandardMode: false, qualitySlice: 'by_software_quality' },
    { isStandardMode: true, qualitySlice: 'by_type' },
  ])(
    'preserves issue filters and legend across Pie → Donut → Pie in Standard mode $isStandardMode',
    async ({ isStandardMode, qualitySlice }) => {
      const { user, onSaveWidget, selectOption } = setup(isStandardMode);
      await selectOption(
        'dashboard.add_widget_modal.define_widget.visualization',
        'dashboard.add_widget_modal.define_widget.visualization.pie_chart',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.metric',
        'dashboard.add_widget_modal.define_widget.metric.issue_count',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.slice_by',
        `dashboard.add_widget_modal.define_widget.slice.${qualitySlice}`,
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.slice_by',
        'dashboard.add_widget_modal.define_widget.slice.by_severity',
      );
      await selectOption(
        'dashboard.add_widget_modal.apply_filters_section.select.status.label',
        'issue.status.OPEN',
      );
      const legend = await screen.findByRole('checkbox', {
        name: 'dashboard.add_widget_modal.customize_visualization.checkbox.show_legend',
      });
      expect(legend).toBeChecked();
      await user.click(legend);
      expect(legend).not.toBeChecked();

      async function switchVisualization(visualization: string) {
        await selectOption(
          'dashboard.add_widget_modal.define_widget.visualization',
          `dashboard.add_widget_modal.define_widget.visualization.${visualization}`,
        );
        expect(
          screen.getByRole('combobox', {
            name: 'dashboard.add_widget_modal.define_widget.visualization',
          }),
        ).toHaveValue(`dashboard.add_widget_modal.define_widget.visualization.${visualization}`);
        expect(
          screen.getByRole('combobox', {
            name: 'dashboard.add_widget_modal.define_widget.slice_by',
          }),
        ).toHaveValue('dashboard.add_widget_modal.define_widget.slice.by_severity');
        expect(
          screen.getByRole('combobox', {
            name: 'dashboard.add_widget_modal.apply_filters_section.select.status.label',
          }),
        ).toHaveValue('issue.status.OPEN');
      }

      await switchVisualization('donut_chart');
      await switchVisualization('pie_chart');
      expect(
        screen.getByRole('checkbox', {
          name: 'dashboard.add_widget_modal.customize_visualization.checkbox.show_legend',
        }),
      ).not.toBeChecked();
      await user.click(
        screen.getByRole('button', {
          name: 'dashboard.add_widget_modal.add_to_dashboard',
        }),
      );
      expect(onSaveWidget).toHaveBeenCalledTimes(1);
      expect(onSaveWidget).toHaveBeenCalledWith({
        widgetType: VisualizationType.PieChart,
        metric: PieChartMetric.IssueCount,
        slice: PieChartIssueSlice.ImpactSeverities,
        filter: '',
        issueStatuses: [IssueStatus.Open],
        scope: CodeScope.Overall,
        showLegend: false,
      });
    },
  );

  it.each([false, true])(
    'clears issue-only filters when switching Donut to line Coverage in Standard mode %s',
    async (isStandardMode) => {
      const { user, onSaveWidget, selectOption } = setup(isStandardMode);
      await selectOption(
        'dashboard.add_widget_modal.define_widget.visualization',
        'dashboard.add_widget_modal.define_widget.visualization.donut_chart',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.metric',
        'dashboard.add_widget_modal.define_widget.metric.issue_count',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.slice_by',
        'dashboard.add_widget_modal.define_widget.slice.by_severity',
      );
      await selectOption(
        'dashboard.add_widget_modal.apply_filters_section.select.status.label',
        'issue.status.OPEN',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.metric',
        'dashboard.add_widget_modal.define_widget.metric.line_count',
      );
      await selectOption(
        'dashboard.add_widget_modal.define_widget.slice_by',
        'dashboard.add_widget_modal.define_widget.slice.by_coverage',
      );
      expect(
        screen.queryByRole('combobox', {
          name: 'dashboard.add_widget_modal.apply_filters_section.select.status.label',
        }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole('button', {
          name: 'dashboard.add_widget_modal.add_to_dashboard',
        }),
      );
      expect(onSaveWidget).toHaveBeenCalledTimes(1);
      expect(onSaveWidget).toHaveBeenCalledWith({
        widgetType: VisualizationType.DonutChart,
        pastry: PieChartPastry.Donut,
        metric: PieChartMetric.LineCount,
        slice: PieChartLineSlice.Coverage,
        filter: '',
        scope: CodeScope.Overall,
        showLegend: true,
      });
    },
  );
});
