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

import { render } from '@testing-library/react';
import { useDashboardProjectContext } from '~adapters/context/dashboardContext';
import { buildProjectRichCountWidgetLink } from '~adapters/helpers/dashboard-widget-urls';
import { useDashboardMeasureQuery } from '~adapters/queries/dashboard-measure';
import { useProjectIssueCountSearchQuery } from '~adapters/queries/project-count-widget-data';
import { useWidgetMetricMetadataQuery } from '~adapters/queries/widget-metric-metadata';
import { MetricKey, MetricType } from '~shared/types/metrics';
import { CountWidget } from '../../../components/visualizations/CountWidget';
import { DashboardMetricType, RichMetricKey } from '../../../data/widgets/shared';
import { IssueResolutionStatistic, CodeScope } from '~shared/types/dashboard-history';
import { computeDashboardMeasureTrendData } from '../../../utils/countWidgetTrend';
import { ProjectCountWidgetWrapper } from '../ProjectCountWidgetWrapper';

jest.mock('~adapters/context/dashboardContext');
jest.mock('~adapters/helpers/dashboard-widget-urls', () => ({
  ...jest.requireActual<typeof import('~adapters/helpers/dashboard-widget-urls')>(
    '~adapters/helpers/dashboard-widget-urls',
  ),
  buildProjectRawCountWidgetLink: jest.fn(),
  buildProjectRichCountWidgetLink: jest.fn(),
}));
jest.mock('~adapters/queries/dashboard-measure');
jest.mock('~adapters/queries/project-count-widget-data');
jest.mock('~adapters/queries/widget-metric-metadata');
jest.mock('../../../components/visualizations/CountWidget', () => ({
  CountWidget: jest.fn(() => <div data-testid="count" />),
}));
jest.mock('../../../utils/countWidgetTrend');
jest.mock('../../../hooks/useMttrFormatters', () => ({
  useMttrFormatters: () => ({ formatMttr: String }),
}));

describe('ProjectCountWidgetWrapper', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.setSystemTime(new Date('2026-08-30T00:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it.each([
    { scope: CodeScope.Overall, responseKey: MetricKey.coverage, value: '82.5' },
    { scope: CodeScope.New, responseKey: MetricKey.new_coverage, value: '100' },
  ])('passes the $scope Coverage value to CountWidget', ({ scope, responseKey, value }) => {
    const measure = {
      api: 'measures-history' as const,
      metricKey: MetricKey.coverage,
      scope,
    };
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useDashboardMeasureQuery).mockReturnValue({
      data: {
        api: 'measures-history',
        history: [
          {
            date: '2026-08-30',
            measures: [{ metric: responseKey, type: MetricType.Percent, value }],
          },
        ],
      },
      isError: false,
      isPending: false,
    } as ReturnType<typeof useDashboardMeasureQuery>);
    jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
      data: {
        [MetricKey.coverage]: {
          key: MetricKey.coverage,
          name: 'Coverage',
          type: MetricType.Percent,
        },
      },
      isError: false,
      isPending: false,
    } as unknown as ReturnType<typeof useWidgetMetricMetadataQuery>);

    render(
      <ProjectCountWidgetWrapper
        metric={{ metricKey: MetricKey.coverage, type: DashboardMetricType.Raw }}
        scope={scope}
      />,
    );

    expect(useDashboardMeasureQuery).toHaveBeenCalledWith(
      {
        entityId: 'branch',
        entityType: 'PROJECT_BRANCH',
        measure,
        months: undefined,
      },
      true,
    );
    expect(CountWidget).toHaveBeenCalledWith(
      expect.objectContaining({ metricKey: MetricKey.coverage, value }),
      undefined,
    );
  });

  it('uses the coerced display type for trend formatting', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useDashboardMeasureQuery).mockReturnValue({
      data: {
        api: 'measures-history',
        history: [
          {
            date: '2026-07-30',
            measures: [{ metric: MetricKey.coverage, type: MetricType.Data, value: '70' }],
          },
          {
            date: '2026-08-30',
            measures: [{ metric: MetricKey.coverage, type: MetricType.Data, value: '80' }],
          },
        ],
      },
      isError: false,
      isPending: false,
    } as ReturnType<typeof useDashboardMeasureQuery>);
    jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
      data: {
        [MetricKey.coverage]: {
          direction: 1,
          key: MetricKey.coverage,
          name: 'Coverage',
          type: MetricType.Data,
        },
      },
      isError: false,
      isPending: false,
    } as unknown as ReturnType<typeof useWidgetMetricMetadataQuery>);

    render(
      <ProjectCountWidgetWrapper
        metric={{ metricKey: MetricKey.coverage, type: DashboardMetricType.Raw }}
        scope={CodeScope.Overall}
        showTrendIndicator
      />,
    );

    expect(computeDashboardMeasureTrendData).toHaveBeenCalledWith(
      expect.objectContaining({
        metric: { direction: 1, type: MetricType.Integer },
      }),
    );
  });

  it('requests and displays 30-day resolved-issues totals without requiring a trend', () => {
    jest.setSystemTime(new Date('2026-03-01T00:00:00Z'));
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useDashboardMeasureQuery).mockReturnValue({
      data: {
        api: 'issue-resolution-history',
        history: [
          ...Array.from({ length: 30 }, (_, index) => ({
            date: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
            distribution: [{ key: 'all', value: 2 }],
          })),
          ...Array.from({ length: 30 }, (_, index) => ({
            date: new Date(Date.UTC(2026, 0, index + 31)).toISOString(),
            distribution: [{ key: 'all', value: 3 }],
          })),
        ],
      },
      isError: false,
      isPending: false,
    } as ReturnType<typeof useDashboardMeasureQuery>);
    jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
      data: {},
      isError: false,
      isPending: false,
    } as ReturnType<typeof useWidgetMetricMetadataQuery>);

    render(
      <ProjectCountWidgetWrapper
        metric={{
          statistic: IssueResolutionStatistic.ResolvedIssues,
          type: DashboardMetricType.IssueResolution,
        }}
        scope={CodeScope.Overall}
      />,
    );

    expect(useDashboardMeasureQuery).toHaveBeenCalledWith(
      expect.objectContaining({ months: 2 }),
      true,
    );
    expect(CountWidget).toHaveBeenCalledWith(
      expect.objectContaining({ showTrendIndicator: false, value: '90' }),
      undefined,
    );
  });

  it('displays zero for a successful empty resolved-issues history', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useDashboardMeasureQuery).mockReturnValue({
      data: { api: 'issue-resolution-history', history: [] },
      isError: false,
      isPending: false,
    } as unknown as ReturnType<typeof useDashboardMeasureQuery>);
    jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
      data: {},
      isError: false,
      isPending: false,
    } as ReturnType<typeof useWidgetMetricMetadataQuery>);

    render(
      <ProjectCountWidgetWrapper
        metric={{
          statistic: IssueResolutionStatistic.ResolvedIssues,
          type: DashboardMetricType.IssueResolution,
        }}
        scope={CodeScope.Overall}
      />,
    );

    expect(CountWidget).toHaveBeenCalledWith(expect.objectContaining({ value: '0' }), undefined);
  });

  it('displays zero for a successful empty issue-count history', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useDashboardMeasureQuery).mockReturnValue({
      data: { api: 'issue-count-history', history: [] },
      isError: false,
      isPending: false,
    } as unknown as ReturnType<typeof useDashboardMeasureQuery>);
    jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
      data: {},
      isError: false,
      isPending: false,
    } as ReturnType<typeof useWidgetMetricMetadataQuery>);

    render(
      <ProjectCountWidgetWrapper
        metric={{ metricKey: RichMetricKey.Issues, type: DashboardMetricType.Rich }}
        scope={CodeScope.Overall}
      />,
    );

    expect(CountWidget).toHaveBeenCalledWith(expect.objectContaining({ value: '0' }), undefined);
  });

  it('keeps new-code rich counts on the issue-search query', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useProjectIssueCountSearchQuery).mockReturnValue({
      data: 7,
      isLoading: false,
    });

    render(
      <ProjectCountWidgetWrapper
        metric={{ metricKey: RichMetricKey.Issues, type: DashboardMetricType.Rich }}
        scope={CodeScope.New}
        showTrendIndicator
      />,
    );

    expect(useProjectIssueCountSearchQuery).toHaveBeenCalledWith(
      expect.objectContaining({ componentKey: 'project', scope: CodeScope.New }),
    );
    expect(useDashboardMeasureQuery).not.toHaveBeenCalled();
    expect(CountWidget).toHaveBeenCalledWith(
      expect.objectContaining({ showTrendIndicator: false, value: '7' }),
      undefined,
    );
  });

  it('builds new-code rich count links using Standard mode', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      componentKey: 'project',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });
    jest.mocked(useProjectIssueCountSearchQuery).mockReturnValue({
      data: 7,
      isLoading: false,
    });

    render(
      <ProjectCountWidgetWrapper
        isStandardMode
        metric={{ metricKey: RichMetricKey.Issues, type: DashboardMetricType.Rich }}
        scope={CodeScope.New}
      />,
    );

    expect(buildProjectRichCountWidgetLink).toHaveBeenCalledWith(
      'project',
      undefined,
      CodeScope.New,
      undefined,
      true,
    );
  });
});
