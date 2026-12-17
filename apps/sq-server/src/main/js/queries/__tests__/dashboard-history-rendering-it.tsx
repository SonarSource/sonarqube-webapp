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

import { AxiosHeaders, type AxiosResponse } from 'axios';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import {
  useDashboardPortfolioContext,
  useDashboardProjectContext,
} from '~adapters/context/dashboardContext';
import { usePortfolioRulesMetadataOrganization } from '~adapters/queries/portfolio-widget-organization-data';
import { useDashboardRuleLabels } from '~adapters/queries/widget-rule-metadata';
import { useWidgetMetricMetadataQuery } from '~adapters/queries/widget-metric-metadata';
import { ProjectTopListWidgetWrapper } from '~feature-dashboards/widget-wrappers/top-list/ProjectTopListWidgetWrapper';
import { PortfolioTopListWidgetWrapper } from '~feature-dashboards/widget-wrappers/top-list/PortfolioTopListWidgetWrapper';
import { PortfolioLineChartWidgetWrapper } from '~feature-dashboards/widget-wrappers/line-chart/PortfolioLineChartWidgetWrapper';
import { ProjectLineChartWidgetWrapper } from '~feature-dashboards/widget-wrappers/line-chart/ProjectLineChartWidgetWrapper';
import { HistoryRange, LineChartGroupBy } from '~feature-dashboards/data/widgets/line-chart';
import { DashboardMetricType, RichMetricKey } from '~feature-dashboards/data/widgets/shared';
import { TopListLimit, TopListRankBy } from '~feature-dashboards/types/widget-common';
import { renderWithContext } from '~shared/helpers/test-utils';
import { byTestId } from '~shared/helpers/testSelector';
import { CodeScope } from '~shared/types/dashboard-history';
import { MetricKey, MetricType } from '~shared/types/metrics';
import { getIssueCountHistory, getMeasuresHistory } from '~sq-server-openapi';

jest.mock('~sq-server-openapi', () => ({
  ...jest.requireActual<typeof import('~sq-server-openapi')>('~sq-server-openapi'),
  getIssueCountHistory: jest.fn(),
  getMeasuresHistory: jest.fn(),
}));
jest.mock('~adapters/context/dashboardContext');
jest.mock('~adapters/queries/widget-rule-metadata');
jest.mock('~adapters/queries/widget-metric-metadata');
jest.mock('~adapters/queries/portfolio-widget-organization-data');
jest.mock('~sq-server-commons/queries/mode', () => ({
  useStandardExperienceModeQuery: () => ({ data: false, error: null, isPending: false }),
}));

function response<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
}

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useDashboardProjectContext).mockReturnValue({
    componentKey: 'project-key',
    projectEntityId: 'branch-id',
    organization: 'server',
    isLoading: false,
  });
  jest.mocked(useDashboardPortfolioContext).mockReturnValue({
    portfolioId: 'portfolio-id',
    getPortfolioMetric: () => undefined,
    entityType: 'PORTFOLIO',
    isEntityTypePending: false,
  });
  jest.mocked(usePortfolioRulesMetadataOrganization).mockReturnValue({
    organization: 'server',
    isLoading: false,
  });
  jest.mocked(useDashboardRuleLabels).mockReturnValue({
    organization: 'server',
    rulesByKey: {
      'java:S1': { name: 'Growing rule' },
      'java:S2': { name: 'Shrinking rule' },
    },
    isError: false,
    isPending: false,
  });
  jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
    data: {
      [MetricKey.lines]: { key: MetricKey.lines, name: 'Lines', type: MetricType.Integer },
    },
    isError: false,
    isPending: false,
  } as ReturnType<typeof useWidgetMetricMetadataQuery>);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const entities = [
  {
    entity: 'project',
    entityId: 'branch-id',
    entityType: 'PROJECT_BRANCH',
    TopList: ProjectTopListWidgetWrapper,
    LineChart: ProjectLineChartWidgetWrapper,
  },
  {
    entity: 'portfolio',
    entityId: 'portfolio-id',
    entityType: 'PORTFOLIO',
    TopList: PortfolioTopListWidgetWrapper,
    LineChart: PortfolioLineChartWidgetWrapper,
  },
] as const;

it.each(entities)(
  'renders each $entity Top-list rule with its own historical trend',
  async ({ entityId, entityType, TopList }) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    jest.spyOn(Date, 'now').mockReturnValue(today.getTime() + DAY / 2);
    const pastDate = new Date(today.getTime() - 30 * DAY).toISOString();
    // Reverse both history and distribution order: row identity must come from the rule key.
    jest.mocked(getIssueCountHistory).mockResolvedValue(
      response({
        issueCountHistory: [
          {
            date: today.toISOString(),
            distribution: [
              { key: 'java:S2', value: 6 },
              { key: 'java:S1', value: 8 },
            ],
          },
          {
            date: pastDate,
            distribution: [
              { key: 'java:S1', value: 2 },
              { key: 'java:S2', value: 12 },
            ],
          },
        ],
      }),
    );
    const widget = {
      limit: TopListLimit.Five,
      metric: { type: DashboardMetricType.Rich, metricKey: RichMetricKey.Issues },
      rankBy: TopListRankBy.Rule,
      scope: CodeScope.Overall,
    } as const;
    renderWithContext(<TopList {...widget} />);

    await byTestId('top-list-row-1').find();
    const growingRow = byTestId('top-list-row-1');
    const shrinkingRow = byTestId('top-list-row-2');
    expect(growingRow.byText('Growing rule').get()).toBeInTheDocument();
    expect(growingRow.byText('8').get()).toBeInTheDocument();
    expect(growingRow.byText(/badge\.relative\.\+300\.0%$/).get()).toBeInTheDocument();
    expect(shrinkingRow.byText('Shrinking rule').get()).toBeInTheDocument();
    expect(shrinkingRow.byText('6').get()).toBeInTheDocument();
    expect(shrinkingRow.byText(/badge\.relative\.-50\.0%$/).get()).toBeInTheDocument();
    const trendRequest = jest
      .mocked(getIssueCountHistory)
      .mock.calls.find(([request]) => request.query.ruleKeys !== undefined);
    expect(trendRequest).toMatchObject([
      {
        query: {
          entityId,
          entityType,
          ruleKeys: ['java:S1', 'java:S2'],
          sliceBy: 'RULE_KEY',
          startDate: pastDate,
          statuses: ['OPEN', 'CONFIRMED', 'ACCEPTED', 'FALSE_POSITIVE'],
        },
      },
    ]);
  },
);

it.each(entities)(
  'narrows the $entity Line history request and rendered points',
  async ({ entity, entityId, entityType, LineChart }) => {
    jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(600);
    jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
    const now = Date.now();
    const daysAgo = (days: number) => new Date(now - days * DAY).toISOString();
    const history = [
      {
        date: daysAgo(45),
        measures: [{ metric: MetricKey.lines, type: MetricType.Integer, value: '99' }],
      },
      {
        date: daysAgo(5),
        measures: [{ metric: MetricKey.lines, type: MetricType.Integer, value: '7' }],
      },
      {
        date: daysAgo(1),
        measures: [{ metric: MetricKey.lines, type: MetricType.Integer, value: '9' }],
      },
    ];
    // Model only the API's date filter. Query construction, caching, series and SVG stay real.
    jest.mocked(getMeasuresHistory).mockImplementation(({ query }) =>
      Promise.resolve(
        response({
          measuresHistory: history.filter(
            (day) => Date.parse(day.date) >= Date.parse(query.startDate),
          ),
        }),
      ),
    );
    const widget = {
      metric: { type: DashboardMetricType.Raw, metricKey: MetricKey.lines },
      groupBy: LineChartGroupBy.None,
      scope: CodeScope.Overall,
      showLegend: false,
    } as const;
    const chartLabel = `${entity}_dashboard.widget.line_chart.aria_label.dashboard.widget.title.over_time.lines`;
    const { rerender } = renderWithContext(
      <LineChart {...widget} historyRange={HistoryRange.Last3Months} />,
    );
    const chart = await screen.findByLabelText(chartLabel);
    fireEvent.mouseMove(chart, { clientX: 64, clientY: 100 });
    expect(await byTestId('line-chart-tooltip').byText('99').find()).toBeInTheDocument();
    fireEvent.mouseMove(chart, { clientX: 576, clientY: 100 });
    expect(await byTestId('line-chart-tooltip').byText('9').find()).toBeInTheDocument();
    expect(jest.mocked(getMeasuresHistory).mock.calls[0][0].query).toMatchObject({
      entityId,
      entityType,
      metricKeys: [MetricKey.lines],
    });
    const wideStart = jest.mocked(getMeasuresHistory).mock.calls[0][0].query.startDate;
    expect(Date.parse(wideStart)).toBeLessThan(Date.parse(history[0].date));

    fireEvent.mouseLeave(chart);
    rerender(<LineChart {...widget} historyRange={HistoryRange.LastMonth} />);
    await waitFor(() => {
      expect(getMeasuresHistory).toHaveBeenCalledTimes(2);
    });
    const narrowRequest = jest.mocked(getMeasuresHistory).mock.calls[1][0].query;
    expect(narrowRequest).toMatchObject({ entityId, entityType, metricKeys: [MetricKey.lines] });
    expect(Date.parse(narrowRequest.startDate)).toBeGreaterThan(Date.parse(history[0].date));
    expect(Date.parse(narrowRequest.startDate)).toBeLessThan(Date.parse(history[1].date));
    const narrowChart = await screen.findByLabelText(chartLabel);
    fireEvent.mouseMove(narrowChart, { clientX: 64, clientY: 100 });
    expect(await byTestId('line-chart-tooltip').byText('7').find()).toBeInTheDocument();
    expect(byTestId('line-chart-tooltip').byText('99').query()).not.toBeInTheDocument();
    fireEvent.mouseMove(narrowChart, { clientX: 576, clientY: 100 });
    expect(await byTestId('line-chart-tooltip').byText('9').find()).toBeInTheDocument();
  },
);
