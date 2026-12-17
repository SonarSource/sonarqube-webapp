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
import { useDashboardProjectContext } from '~adapters/context/dashboardContext';
import { useProjectRatingBadgeMeasuresQuery } from '~adapters/queries/project-rating-badge-widget-data';
import { useWidgetMetricMetadataQuery } from '~adapters/queries/widget-metric-metadata';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { MetricKey, MetricType } from '~shared/types/metrics';
import { CodeScope } from '~shared/types/dashboard-history';
import { ProjectRatingBadgeWidgetWrapper } from '../ProjectRatingBadgeWidgetWrapper';

jest.mock('~adapters/components/measure/Measure', () => ({
  __esModule: true,
  default: ({ componentKey, value }: { componentKey?: string; value: string }) => (
    <div data-testid="measure">{`${componentKey}:${value}`}</div>
  ),
}));

jest.mock('~adapters/context/dashboardContext');

jest.mock('~adapters/helpers/dashboard-widget-urls', () => ({
  getProjectDashboardMeasuresUrl: () => '#',
}));

jest.mock('~adapters/queries/project-rating-badge-widget-data', () => ({
  useProjectRatingBadgeMeasuresQuery: jest.fn(),
}));

jest.mock('~adapters/queries/widget-metric-metadata', () => ({
  useWidgetMetricMetadataQuery: jest.fn(),
}));

jest.mock('../ProjectQualityGateStatusBadge', () => ({
  ProjectQualityGateStatusBadge: ({ status }: { status: string }) => (
    <div data-testid="quality-gate-status">{status}</div>
  ),
}));

beforeEach(() => {
  jest.mocked(useDashboardProjectContext).mockReturnValue({
    componentKey: 'project-key',
    isLoading: false,
    organization: 'org',
    projectEntityId: 'branch',
  });
  jest.mocked(useProjectRatingBadgeMeasuresQuery).mockReturnValue({
    data: [{ metric: MetricKey.reliability_rating, value: '2' }],
    isLoading: false,
  } as unknown as ReturnType<typeof useProjectRatingBadgeMeasuresQuery>);
  jest.mocked(useWidgetMetricMetadataQuery).mockReturnValue({
    data: {
      [MetricKey.reliability_rating]: {
        key: MetricKey.reliability_rating,
        name: 'Reliability',
        type: MetricType.Rating,
      },
      [MetricKey.sca_rating_any_issue]: {
        key: MetricKey.sca_rating_any_issue,
        name: 'SCA rating',
        type: MetricType.Rating,
      },
      [MetricKey.alert_status]: {
        key: MetricKey.alert_status,
        name: 'Quality gate',
        type: MetricType.Level,
      },
    },
    isLoading: false,
  } as unknown as ReturnType<typeof useWidgetMetricMetadataQuery>);
});

describe('ProjectRatingBadgeWidgetWrapper integration', () => {
  it('renders a rating returned by the project adapter', () => {
    renderWidget(MetricKey.reliability_rating);

    expect(screen.getByText('project-key:2')).toBeInTheDocument();
    expect(useProjectRatingBadgeMeasuresQuery).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'project-key' }),
      { enabled: true },
    );
  });

  it.each([
    { metricKey: MetricKey.reliability_rating, newMetricKey: MetricKey.new_reliability_rating },
    { metricKey: MetricKey.sca_rating_any_issue, newMetricKey: MetricKey.new_sca_rating_any_issue },
  ])(
    'forwards distinct Overall and New rating values for $metricKey',
    ({ metricKey, newMetricKey }) => {
      jest.mocked(useProjectRatingBadgeMeasuresQuery).mockReturnValue({
        data: [{ metric: metricKey, value: '5' }],
        isLoading: false,
      } as unknown as ReturnType<typeof useProjectRatingBadgeMeasuresQuery>);
      const overall = renderWidget(metricKey);
      expect(screen.getByText('project-key:5')).toBeInTheDocument();
      expect(useProjectRatingBadgeMeasuresQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ metricKeys: metricKey }),
        { enabled: true },
      );
      overall.unmount();

      jest.mocked(useProjectRatingBadgeMeasuresQuery).mockReturnValue({
        data: [{ metric: newMetricKey, period: { index: 1, value: '1' } }],
        isLoading: false,
      } as unknown as ReturnType<typeof useProjectRatingBadgeMeasuresQuery>);
      renderWidget(metricKey, CodeScope.New);
      expect(screen.getByText('project-key:1')).toBeInTheDocument();
      expect(screen.queryByText('project-key:5')).not.toBeInTheDocument();
      expect(useProjectRatingBadgeMeasuresQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ metricKeys: newMetricKey }),
        { enabled: true },
      );
    },
  );

  it('forwards the current branch to the measures query', () => {
    jest.mocked(useDashboardProjectContext).mockReturnValue({
      branchLike: { isMain: false, name: 'feature/foo' },
      componentKey: 'project-key',
      isLoading: false,
      organization: 'org',
      projectEntityId: 'branch',
    });

    renderWidget(MetricKey.reliability_rating);

    expect(useProjectRatingBadgeMeasuresQuery).toHaveBeenCalledWith(
      expect.objectContaining({ branch: 'feature/foo', component: 'project-key' }),
      { enabled: true },
    );
  });

  it('delegates quality-gate status rendering', () => {
    jest.mocked(useProjectRatingBadgeMeasuresQuery).mockReturnValue({
      data: [{ metric: MetricKey.alert_status, value: 'ERROR' }],
      isLoading: false,
    } as unknown as ReturnType<typeof useProjectRatingBadgeMeasuresQuery>);

    renderWidget(MetricKey.alert_status);

    expect(screen.getByTestId('quality-gate-status')).toHaveTextContent('ERROR');
  });
});

function renderWidget(metricKey: MetricKey, scope = CodeScope.Overall) {
  return renderWithRouter(<ProjectRatingBadgeWidgetWrapper metricKey={metricKey} scope={scope} />, {
    initialEntries: ['/?id=project-key'],
  });
}
