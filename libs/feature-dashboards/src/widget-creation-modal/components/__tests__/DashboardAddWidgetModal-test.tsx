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

import { screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { MetricKey } from '~shared/types/metrics';
import type { WidgetBodyMap, WidgetHeaderMap } from '../../../dashboard-layout/logic/types';
import { DashboardMetricType, type DashboardMetric } from '../../../data/widgets/shared';
import { type CompleteWidgetConfig } from '../../../data/widgets';
import { type ProjectDashboardWidgetV1PropMap } from '../../../types/dashboard-widget';
import { CodeScope } from '~shared/types/dashboard-history';
import { VisualizationType, type WidgetMetricPickerOptions } from '../../../types/widget-common';
import { DashboardAddWidgetModal, DashboardAddWidgetModalMode } from '../DashboardAddWidgetModal';

describe('DashboardAddWidgetModal', () => {
  const noopHeader = () => null;
  const noopBody = () => null;

  const headerMap = {
    count: noopHeader,
    deprecated: noopHeader,
    donutChart: noopHeader,
    lineChart: noopHeader,
    pieChart: noopHeader,
    ratingBadge: noopHeader,
  } as unknown as WidgetHeaderMap<ProjectDashboardWidgetV1PropMap>;

  const bodyMap = {
    count: noopBody,
    deprecated: noopBody,
    donutChart: noopBody,
    lineChart: noopBody,
    pieChart: noopBody,
    ratingBadge: noopBody,
  } as unknown as WidgetBodyMap<ProjectDashboardWidgetV1PropMap>;

  const metricPickerOptions: WidgetMetricPickerOptions = {
    countMetrics: [{ group: 'g', items: [{ label: 'N', value: MetricKey.ncloc }] }],
    lineChartMetrics: [{ group: 'g', items: [{ label: 'L', value: MetricKey.violations }] }],
    ratingBadgeMetrics: [
      { group: 'g', items: [{ label: 'R', value: MetricKey.reliability_rating }] },
    ],
  };

  const countMetric: DashboardMetric = {
    type: DashboardMetricType.Raw,
    metricKey: MetricKey.ncloc,
  };

  const completeCountWidget: CompleteWidgetConfig = {
    widgetType: VisualizationType.Count,
    metric: countMetric,
    scope: CodeScope.Overall,
  };

  function renderModal(
    props: Partial<ComponentProps<typeof DashboardAddWidgetModal>> & {
      renderOptions?: ComponentProps<typeof DashboardAddWidgetModal>['renderOptions'];
    } = {},
  ) {
    const onOpenChange = jest.fn();
    const onSaveWidget: jest.MockedFunction<(props: CompleteWidgetConfig) => void> = jest.fn();
    const renderOptions =
      props.renderOptions ??
      (({ isEditMode }: { isEditMode: boolean }) => (
        <div data-is-edit={String(isEditMode)} data-testid="options-slot">
          options
        </div>
      ));

    const result = renderWithRouter(
      <DashboardAddWidgetModal
        isOpen
        metricPickerOptions={metricPickerOptions}
        mode={DashboardAddWidgetModalMode.Add}
        onOpenChange={onOpenChange}
        onSaveWidget={onSaveWidget}
        reducerOptions={{
          isPortfolioWidgetConfigurator: false,
          supportsNewCodeScopeForMetric: () => true,
        }}
        renderOptions={renderOptions}
        retireHotspotWidgets
        widgetBodyMap={bodyMap}
        widgetHeaderMap={headerMap}
        {...props}
      />,
    );

    return { ...result, onOpenChange, onSaveWidget };
  }

  it('renders add mode title and disables save until configuration is complete', () => {
    renderModal();

    expect(screen.getByText('dashboard.add_widget_modal.title')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'dashboard.add_widget_modal.add_to_dashboard' }),
    ).toBeDisabled();
    expect(screen.getByTestId('options-slot')).toHaveAttribute('data-is-edit', 'false');
  });

  it('passes metric picker options and dispatch into renderOptions', () => {
    const renderOptions: jest.MockedFunction<
      ComponentProps<typeof DashboardAddWidgetModal>['renderOptions']
    > = jest.fn(({ isEditMode }) => (
      <div data-is-edit={String(isEditMode)} data-testid="options-slot">
        options
      </div>
    ));

    renderModal({ renderOptions });

    expect(renderOptions.mock.calls[0][0].metricPickerOptions).toBe(metricPickerOptions);
    expect(typeof renderOptions.mock.calls[0][0].dispatch).toBe('function');
  });

  it('initializes edit mode from initialWidget and enables save', async () => {
    const { user, onSaveWidget, onOpenChange } = renderModal({
      initialWidget: completeCountWidget,
      mode: DashboardAddWidgetModalMode.Edit,
    });

    await waitFor(() => {
      expect(screen.getByText('dashboard.edit_widget_modal.title')).toBeInTheDocument();
    });

    expect(screen.getByTestId('options-slot')).toHaveAttribute('data-is-edit', 'true');

    const saveButton = screen.getByRole('button', { name: 'dashboard.edit_widget_modal.save' });
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);
    expect(onSaveWidget).toHaveBeenCalledTimes(1);
    const saved = onSaveWidget.mock.calls[0]?.[0];
    expect(saved).toMatchObject({
      widgetType: VisualizationType.Count,
      scope: CodeScope.Overall,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('clears the metric while keeping visualization locked when editing an existing retired hotspot widget', async () => {
    const initialHotspotWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.RatingBadge,
      metricKey: MetricKey.security_review_rating,
      scope: CodeScope.Overall,
    };

    const { user, onSaveWidget } = renderModal({
      initialWidget: initialHotspotWidget,
      mode: DashboardAddWidgetModalMode.Edit,
      renderOptions: ({ dispatch, isEditMode, state }) => (
        <div
          data-is-edit={String(isEditMode)}
          data-selected-type={String(state.selectedType)}
          data-testid="options-slot"
        >
          <button
            onClick={() => {
              dispatch({ type: 'SET_METRIC_KEY', metricKey: MetricKey.reliability_rating });
            }}
            type="button"
          >
            Select replacement badge metric
          </button>
        </div>
      ),
    });

    await waitFor(() => {
      expect(screen.getByTestId('options-slot')).toHaveAttribute('data-is-edit', 'true');
    });
    expect(screen.getByTestId('options-slot')).toHaveAttribute(
      'data-selected-type',
      VisualizationType.RatingBadge,
    );

    const saveButton = screen.getByRole('button', { name: 'dashboard.edit_widget_modal.save' });
    expect(saveButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Select replacement badge metric' }));
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);
    expect(onSaveWidget).toHaveBeenCalledWith(
      expect.objectContaining({
        metricKey: MetricKey.reliability_rating,
        widgetType: VisualizationType.RatingBadge,
      }),
    );
  });

  it('preserves in-progress replacement selection when parent rerenders with a fresh initialWidget reference', async () => {
    const makeHotspotWidget = (): CompleteWidgetConfig => ({
      widgetType: VisualizationType.RatingBadge,
      metricKey: MetricKey.security_review_rating,
      scope: CodeScope.Overall,
    });
    const onOpenChange = jest.fn();
    const onSaveWidget = jest.fn();
    const renderOptions: ComponentProps<typeof DashboardAddWidgetModal>['renderOptions'] = ({
      dispatch,
      state,
    }) => (
      <div data-selected-type={String(state.selectedType)} data-testid="options-slot">
        <button
          onClick={() => {
            dispatch({ type: 'SET_METRIC_KEY', metricKey: MetricKey.reliability_rating });
          }}
          type="button"
        >
          Select reliability rating
        </button>
      </div>
    );

    const buildModal = (initialWidget: CompleteWidgetConfig) => (
      <DashboardAddWidgetModal
        initialWidget={initialWidget}
        isOpen
        metricPickerOptions={metricPickerOptions}
        mode={DashboardAddWidgetModalMode.Edit}
        onOpenChange={onOpenChange}
        onSaveWidget={onSaveWidget}
        reducerOptions={{
          isPortfolioWidgetConfigurator: true,
          supportsNewCodeScopeForMetric: () => true,
        }}
        renderOptions={renderOptions}
        retireHotspotWidgets
        widgetBodyMap={bodyMap}
        widgetHeaderMap={headerMap}
      />
    );

    const { rerender, user } = renderWithRouter(buildModal(makeHotspotWidget()));

    const saveButton = screen.getByRole('button', { name: 'dashboard.edit_widget_modal.save' });
    expect(saveButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Select reliability rating' }));
    expect(saveButton).toBeEnabled();
    expect(screen.getByTestId('options-slot')).toHaveAttribute(
      'data-selected-type',
      VisualizationType.RatingBadge,
    );

    // Simulate a parent rerender passing a brand-new initialWidget object while the modal stays open.
    rerender(buildModal(makeHotspotWidget()));

    expect(saveButton).toBeEnabled();
    expect(screen.getByTestId('options-slot')).toHaveAttribute(
      'data-selected-type',
      VisualizationType.RatingBadge,
    );
  });

  it.each([
    {
      mode: DashboardAddWidgetModalMode.Add,
      initialWidget: undefined,
      saveLabel: 'dashboard.add_widget_modal.add_to_dashboard',
    },
    {
      mode: DashboardAddWidgetModalMode.Edit,
      initialWidget: {
        widgetType: VisualizationType.Count,
        metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.security_hotspots },
        scope: CodeScope.Overall,
      } satisfies CompleteWidgetConfig,
      saveLabel: 'dashboard.edit_widget_modal.save',
    },
  ])(
    'clears a previous complete configuration when reopening in $mode mode',
    ({ mode, initialWidget, saveLabel }) => {
      const buildModal = (
        isOpen: boolean,
        nextProps: Partial<ComponentProps<typeof DashboardAddWidgetModal>> = {},
      ) => (
        <DashboardAddWidgetModal
          initialWidget={completeCountWidget}
          isOpen={isOpen}
          metricPickerOptions={metricPickerOptions}
          mode={DashboardAddWidgetModalMode.Edit}
          onOpenChange={jest.fn()}
          onSaveWidget={jest.fn()}
          reducerOptions={{
            isPortfolioWidgetConfigurator: false,
            supportsNewCodeScopeForMetric: () => true,
          }}
          renderOptions={() => null}
          retireHotspotWidgets
          widgetBodyMap={bodyMap}
          widgetHeaderMap={headerMap}
          {...nextProps}
        />
      );
      const { rerender } = renderWithRouter(buildModal(true));
      expect(
        screen.getByRole('button', { name: 'dashboard.edit_widget_modal.save' }),
      ).toBeEnabled();
      rerender(buildModal(false));
      rerender(buildModal(true, { mode, initialWidget }));
      expect(screen.getByRole('button', { name: saveLabel })).toBeDisabled();
    },
  );

  it('disables Save without clearing the draft when hotspot retirement enables mid-edit', async () => {
    const hotspotWidget: CompleteWidgetConfig = {
      widgetType: VisualizationType.RatingBadge,
      metricKey: MetricKey.security_review_rating,
      scope: CodeScope.Overall,
      showBreakdown: true,
    };

    const renderOptions: ComponentProps<typeof DashboardAddWidgetModal>['renderOptions'] = ({
      dispatch,
      state,
    }) => (
      <div data-selected-type={String(state.selectedType)} data-testid="options-slot">
        <button
          onClick={() => {
            dispatch({
              type: 'SET_METRIC_KEY',
              metricKey: MetricKey.reliability_rating,
            });
          }}
          type="button"
        >
          Select reliability rating
        </button>
      </div>
    );

    const buildModal = (retireHotspotWidgets: boolean) => (
      <DashboardAddWidgetModal
        initialWidget={hotspotWidget}
        isOpen
        metricPickerOptions={metricPickerOptions}
        mode={DashboardAddWidgetModalMode.Edit}
        onOpenChange={jest.fn()}
        onSaveWidget={jest.fn()}
        reducerOptions={{
          isPortfolioWidgetConfigurator: false,
          supportsNewCodeScopeForMetric: () => true,
        }}
        renderOptions={renderOptions}
        retireHotspotWidgets={retireHotspotWidgets}
        widgetBodyMap={bodyMap}
        widgetHeaderMap={headerMap}
      />
    );

    const { rerender, user } = renderWithRouter(buildModal(false));
    const saveButton = screen.getByRole('button', { name: 'dashboard.edit_widget_modal.save' });
    expect(saveButton).toBeEnabled();

    rerender(buildModal(true));
    expect(saveButton).toBeDisabled();
    expect(screen.getByTestId('options-slot')).toHaveAttribute(
      'data-selected-type',
      VisualizationType.RatingBadge,
    );

    await user.click(screen.getByRole('button', { name: 'Select reliability rating' }));
    expect(saveButton).toBeEnabled();
  });

  it('closes via secondary cancel and resets when modal requests close', async () => {
    const { user, onOpenChange } = renderModal();

    await user.click(screen.getByRole('button', { name: 'cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('resets add mode when opened after being closed', async () => {
    const onOpenChange = jest.fn();
    const onSaveWidget = jest.fn();
    const renderOptions = ({ isEditMode }: { isEditMode: boolean }) => (
      <div data-is-edit={String(isEditMode)} data-testid="options-slot">
        options
      </div>
    );

    const modal = (isOpen: boolean) => (
      <DashboardAddWidgetModal
        isOpen={isOpen}
        metricPickerOptions={metricPickerOptions}
        mode={DashboardAddWidgetModalMode.Add}
        onOpenChange={onOpenChange}
        onSaveWidget={onSaveWidget}
        reducerOptions={{
          isPortfolioWidgetConfigurator: false,
          supportsNewCodeScopeForMetric: () => true,
        }}
        renderOptions={renderOptions}
        retireHotspotWidgets
        widgetBodyMap={bodyMap}
        widgetHeaderMap={headerMap}
      />
    );

    const { rerender } = renderWithRouter(modal(true));

    await waitFor(() => {
      expect(screen.getByTestId('options-slot')).toBeInTheDocument();
    });

    rerender(modal(false));
    rerender(modal(true));

    await waitFor(() => {
      expect(screen.getByTestId('options-slot')).toHaveAttribute('data-is-edit', 'false');
    });
  });
});
