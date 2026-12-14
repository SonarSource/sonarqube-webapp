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

import { fireEvent, screen } from '@testing-library/react';
import { renderWithRouter } from '~shared/helpers/test-utils';
import type { WidgetBodyMap, WidgetHeaderMap } from '../../../dashboard-layout/logic/types';
import { HotspotSliceV0, PieChartMetricV0 } from '../../../data/schema/v0';
import { DashboardMetricType, IssueStatus, RichMetricKey } from '../../../data/widgets/shared';
import {
  PieChartIssueSlice,
  PieChartMetric,
  type PieChartWidgetProps,
  type ProjectDashboardWidgetV1PropMap,
} from '../../../types/dashboard-widget';
import { PieChartPastry } from '../../../types/visualization';
import { CodeScope } from '~shared/types/dashboard-history';
import { TopListLimit, TopListRankBy, VisualizationType } from '../../../types/widget-common';
import { PortfolioDeprecatedWidgetHeader } from '../../../widget-wrappers/deprecated/DeprecatedWidget';
import { ConfigureWidgetPreview } from '../ConfigureWidgetPreview';

function StatusHeader({ issueStatuses }: Readonly<PieChartWidgetProps>) {
  return <div>Header statuses: {issueStatuses?.join(',') ?? 'All'}</div>;
}

function StatusBody({ issueStatuses }: Readonly<PieChartWidgetProps>) {
  return <div>Body statuses: {issueStatuses?.join(',') ?? 'All'}</div>;
}

describe('ConfigureWidgetPreview', () => {
  const noopHeader = () => null;
  const noopBody = () => null;

  const headerMap: WidgetHeaderMap<ProjectDashboardWidgetV1PropMap> = {
    count: noopHeader,
    deprecated: noopHeader,
    donutChart: noopHeader,
    lineChart: noopHeader,
    pieChart: noopHeader,
    ratingBadge: noopHeader,
    topList: noopHeader,
  };

  const bodyMap: WidgetBodyMap<ProjectDashboardWidgetV1PropMap> = {
    count: noopBody,
    deprecated: noopBody,
    donutChart: noopBody,
    lineChart: noopBody,
    pieChart: noopBody,
    ratingBadge: noopBody,
    topList: noopBody,
  };

  it('shows placeholder when complete config is null', () => {
    renderWithRouter(
      <ConfigureWidgetPreview
        bodyMap={bodyMap}
        completeConfig={null}
        headerMap={headerMap}
        retireHotspotWidgets
      />,
    );

    expect(screen.getByTestId('widget-preview-pane')).toBeInTheDocument();
    expect(screen.getByText('dashboard.add_widget_modal.preview.placeholder')).toBeInTheDocument();
  });

  it('renders top list header and body when config is complete', () => {
    function TopListHeader() {
      return <div data-testid="top-list-preview-header" />;
    }

    function TopListBody() {
      return <div data-testid="top-list-preview-body" />;
    }

    renderWithRouter(
      <ConfigureWidgetPreview
        bodyMap={{ ...bodyMap, topList: TopListBody }}
        completeConfig={{
          widgetType: VisualizationType.TopList,
          limit: TopListLimit.Five,
          metric: {
            metricKey: RichMetricKey.Issues,
            type: DashboardMetricType.Rich,
          },
          rankBy: TopListRankBy.Rule,
          scope: CodeScope.Overall,
        }}
        headerMap={{ ...headerMap, topList: TopListHeader }}
        retireHotspotWidgets
      />,
    );

    expect(screen.getByTestId('top-list-preview-header')).toBeInTheDocument();
    expect(screen.getByTestId('top-list-preview-body')).toBeInTheDocument();
    expect(screen.getByTestId('widget-preview-body')).toBeInTheDocument();
  });

  it.each([
    { widgetType: VisualizationType.PieChart },
    { widgetType: VisualizationType.DonutChart, pastry: PieChartPastry.Donut },
  ] as const)('updates $widgetType preview headers and bodies when statuses change', (kind) => {
    const renderPreview = (issueStatuses: IssueStatus[] | undefined) => (
      <ConfigureWidgetPreview
        bodyMap={{ ...bodyMap, pieChart: StatusBody, donutChart: StatusBody }}
        completeConfig={{
          ...kind,
          filter: '',
          metric: PieChartMetric.IssueCount,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: PieChartIssueSlice.ImpactSeverities,
          issueStatuses,
        }}
        headerMap={{ ...headerMap, pieChart: StatusHeader, donutChart: StatusHeader }}
        retireHotspotWidgets
      />
    );
    const { rerender } = renderWithRouter(renderPreview([IssueStatus.Open, IssueStatus.Confirmed]));
    expect(screen.getByText('Header statuses: OPEN,CONFIRMED')).toBeInTheDocument();
    expect(screen.getByText('Body statuses: OPEN,CONFIRMED')).toBeInTheDocument();
    rerender(renderPreview([IssueStatus.Accepted]));
    expect(screen.getByText('Header statuses: ACCEPTED')).toBeInTheDocument();
    expect(screen.getByText('Body statuses: ACCEPTED')).toBeInTheDocument();
    rerender(renderPreview(undefined));
    expect(screen.getByText('Header statuses: All')).toBeInTheDocument();
    expect(screen.getByText('Body statuses: All')).toBeInTheDocument();
  });

  it('blocks click actions in the preview body', () => {
    function TopListBody() {
      return <button type="button">Preview action</button>;
    }

    renderWithRouter(
      <ConfigureWidgetPreview
        bodyMap={{ ...bodyMap, topList: TopListBody }}
        completeConfig={{
          widgetType: VisualizationType.TopList,
          limit: TopListLimit.Five,
          metric: {
            metricKey: RichMetricKey.Issues,
            type: DashboardMetricType.Rich,
          },
          rankBy: TopListRankBy.Rule,
          scope: CodeScope.Overall,
        }}
        headerMap={headerMap}
        retireHotspotWidgets
      />,
    );

    const previewBody = screen.getByTestId('widget-preview-body');
    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    const preventDefault = jest.spyOn(clickEvent, 'preventDefault');
    const stopPropagation = jest.spyOn(clickEvent, 'stopPropagation');

    fireEvent(previewBody, clickEvent);

    expect(preventDefault).toHaveBeenCalled();
    expect(stopPropagation).toHaveBeenCalled();
  });

  it('renders retired hotspot pie previews through the deprecated widget header map', () => {
    renderWithRouter(
      <ConfigureWidgetPreview
        bodyMap={bodyMap}
        completeConfig={{
          widgetType: VisualizationType.PieChart,
          filter: '',
          metric: PieChartMetricV0.HotspotCount,
          scope: CodeScope.Overall,
          showLegend: true,
          slice: HotspotSliceV0.SecurityCategory,
        }}
        headerMap={{ ...headerMap, deprecated: PortfolioDeprecatedWidgetHeader }}
        retireHotspotWidgets
      />,
    );

    expect(
      screen.getByText(
        'dashboard.pie_chart.header.metric.hotspot_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.rules',
      ),
    ).toBeInTheDocument();
  });
});
