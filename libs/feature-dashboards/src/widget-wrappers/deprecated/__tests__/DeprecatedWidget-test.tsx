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
import { SharedDocLink } from '~adapters/helpers/docs';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { CodeScope } from '~shared/types/dashboard-history';
import { MetricKey } from '~shared/types/metrics';
import { WidgetInstanceProvider } from '../../../dashboard-layout/shared/WidgetInstanceContext';
import { HotspotSliceV0, PieChartMetricV0 } from '../../../data/schema/v0';
import { WidgetDeprecationId, type DeprecatedWidgetProps } from '../../../data/schema/v1';
import {
  DeprecatedWidget,
  DeprecatedWidgetHeader,
  PortfolioDeprecatedWidgetHeader,
} from '../DeprecatedWidget';

jest.mock('~adapters/helpers/docs', () => ({
  ...jest.requireActual<typeof import('~adapters/helpers/docs')>('~adapters/helpers/docs'),
  useSharedDocUrl: (link: SharedDocLink) => `https://docs.example${link}`,
}));

const props: DeprecatedWidgetProps = {
  deprecationId: WidgetDeprecationId.SecurityHotspots,
  originalWidget: {
    dimensions: { height: 4, width: 3 },
    key: 'legacy-hotspot',
    position: { x: 0, y: 0 },
    props: {
      metric: { metricKey: MetricKey.security_hotspots, type: 'raw' },
      scope: CodeScope.Overall,
    },
    type: 'count',
  },
  scope: CodeScope.Overall,
};

describe('DeprecatedWidget', () => {
  it('renders the localized title and code scope in the header', () => {
    renderWithRouter(<DeprecatedWidgetHeader {...props} />);

    expect(screen.getByRole('heading', { name: MetricKey.security_hotspots })).toBeInTheDocument();
    expect(screen.getByText('dashboard_widget.codescope.overall')).toBeInTheDocument();
  });

  it('uses portfolio slice wording in PortfolioDeprecatedWidgetHeader', () => {
    renderWithRouter(
      <PortfolioDeprecatedWidgetHeader
        deprecationId={WidgetDeprecationId.SecurityHotspots}
        originalWidget={{
          dimensions: { height: 6, width: 6 },
          key: 'legacy-portfolio-pie',
          position: { x: 0, y: 0 },
          props: {
            filter: '',
            metric: PieChartMetricV0.HotspotCount,
            scope: CodeScope.Overall,
            showLegend: true,
            slice: HotspotSliceV0.SecurityCategory,
          },
          type: 'pieChart',
        }}
        scope={CodeScope.Overall}
      />,
    );

    expect(
      screen.getByText(
        'dashboard.pie_chart.header.metric.hotspot_count dashboard.pie_chart.header.join_by dashboard.pie_chart.header.slice.rules',
      ),
    ).toBeInTheDocument();
  });

  it('renders the deprecation heading, message, and platform documentation link in the toggletip', async () => {
    const { user } = renderWithRouter(<DeprecatedWidget {...props} />);

    expect(
      screen.getByRole('heading', { name: 'dashboard.widget.hotspots_removed.title' }),
    ).toBeInTheDocument();
    expect(screen.getByText('dashboard.widget.deprecated.message')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'toggletip.help' }));

    expect(
      await screen.findByText('dashboard.widget.hotspots_removed.description'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /dashboard\.widget\.deprecated\.documentation/ }),
    ).toHaveAttribute('href', `https://docs.example${SharedDocLink.SecurityHotspotsDeprecation}`);
  });

  it('uses a compact presentation without the multiline subtitle on short widgets', async () => {
    const { user } = renderWithRouter(
      <WidgetInstanceProvider dimensions={{ height: 2, width: 4 }} widgetKey="short-hotspot">
        <DeprecatedWidget {...props} />
      </WidgetInstanceProvider>,
    );

    expect(
      screen.getByRole('heading', { name: 'dashboard.widget.hotspots_removed.title' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('dashboard.widget.deprecated.message')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'toggletip.help' }));
    expect(
      await screen.findByText('dashboard.widget.hotspots_removed.description'),
    ).toBeInTheDocument();
  });
});
