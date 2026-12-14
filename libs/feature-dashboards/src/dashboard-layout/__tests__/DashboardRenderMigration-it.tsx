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
import { renderWithRouter } from '~shared/helpers/test-utils';
import { CodeScope } from '~shared/types/dashboard-history';
import { MetricKey } from '~shared/types/metrics';
import { DashboardMetricType } from '../../data/schema/common';
import { migrateWidgetV0ToV1 } from '../../data/schema/migrations/v0-to-v1';
import type { DashboardWidgetPropMapV1 } from '../../data/schema/v1';
import { widgetEditBehaviorMap } from '../../data/widgets';
import {
  parseDashboardLayoutFromJsonString,
  stringifyDashboardLayout,
} from '../../helpers/dashboard-layout';
import {
  DeprecatedWidget,
  DeprecatedWidgetHeader,
} from '../../widget-wrappers/deprecated/DeprecatedWidget';
import { Dashboard } from '../Dashboard';
import type { DashboardInstance, WidgetBodyMap, WidgetHeaderMap } from '../logic/types';
import type { DashboardWidgetPropMapV0 } from '../../data/schema/v0';

jest.mock('~shared/hooks/useIntersectionObserver', () => ({
  useIntersectionObserver: () => ({ isIntersecting: true }),
}));

const persistedV0Layout = {
  version: 0,
  children: [
    {
      type: 'implicit',
      children: [
        {
          type: 'count',
          key: 'hotspot-count',
          position: { x: 0, y: 0 },
          dimensions: { width: 3, height: 4 },
          props: {
            metric: { metricKey: MetricKey.security_hotspots, type: DashboardMetricType.Raw },
            scope: CodeScope.Overall,
          },
        },
        {
          type: 'count',
          key: 'coverage-count',
          position: { x: 3, y: 0 },
          dimensions: { width: 3, height: 4 },
          props: {
            metric: { metricKey: MetricKey.coverage, type: DashboardMetricType.Raw },
            scope: CodeScope.Overall,
          },
        },
      ],
    },
  ],
};

function TestDashboardHarness({
  dashboard,
  isEditing,
  onCountBodyRender,
  onDashboardChange = jest.fn(),
  onWidgetEdit = jest.fn(),
}: Readonly<{
  dashboard: DashboardInstance<DashboardWidgetPropMapV0>;
  isEditing: boolean;
  onCountBodyRender: jest.Mock;
  onDashboardChange?: jest.Mock;
  onWidgetEdit?: jest.Mock;
}>) {
  const noop = () => null;

  const bodyMap: WidgetBodyMap<DashboardWidgetPropMapV1> = {
    count: (props) => {
      onCountBodyRender(props);
      return <div data-testid="live-count-body">{props.metric.type}</div>;
    },
    deprecated: DeprecatedWidget,
    donutChart: noop,
    lineChart: noop,
    pieChart: noop,
    ratingBadge: noop,
    topList: noop,
  };

  const headerMap: WidgetHeaderMap<DashboardWidgetPropMapV1> = {
    count: () => <div data-testid="live-count-header">Coverage</div>,
    deprecated: DeprecatedWidgetHeader,
    donutChart: noop,
    lineChart: noop,
    pieChart: noop,
    ratingBadge: noop,
    topList: noop,
  };

  return (
    <Dashboard
      bodyMap={bodyMap}
      dashboard={dashboard}
      editBehaviorMap={widgetEditBehaviorMap}
      headerMap={headerMap}
      isEditing={isEditing}
      onAddWidgetToSection={jest.fn()}
      onDashboardChange={onDashboardChange}
      onWidgetEdit={onWidgetEdit}
      transformWidgetForRender={migrateWidgetV0ToV1}
      width={12}
    />
  );
}

describe('Dashboard render-time hotspot migration', () => {
  it('renders hotspot widgets as DeprecatedWidget in readonly mode without mutating persisted V0 JSON', () => {
    const parsed = parseDashboardLayoutFromJsonString(JSON.stringify(persistedV0Layout), {
      layoutDomain: 'project',
    });
    const onCountBodyRender = jest.fn();

    renderWithRouter(
      <TestDashboardHarness
        dashboard={parsed}
        isEditing={false}
        onCountBodyRender={onCountBodyRender}
      />,
    );

    // Hotspot widget renders as DeprecatedWidget and never reaches the live count body renderer.
    expect(
      screen.getByRole('heading', { name: 'dashboard.widget.hotspots_removed.title' }),
    ).toBeInTheDocument();
    expect(screen.getByText('dashboard.widget.deprecated.message')).toBeInTheDocument();
    expect(onCountBodyRender).toHaveBeenCalledTimes(1);
    expect(onCountBodyRender).toHaveBeenCalledWith(
      expect.objectContaining({
        metric: { metricKey: MetricKey.coverage, type: DashboardMetricType.Raw },
      }),
    );

    // Persisted layout remains untouched V0 — nothing was applied to storage.
    expect(parsed.version).toBe(0);
    expect(JSON.parse(stringifyDashboardLayout(parsed))).toEqual(persistedV0Layout);
  });

  it('renders retired hotspot widgets as DeprecatedWidget in edit mode while leaving Edit and Delete actions intact on the V0 layout', async () => {
    const parsed = parseDashboardLayoutFromJsonString(JSON.stringify(persistedV0Layout), {
      layoutDomain: 'project',
    });
    const onDashboardChange = jest.fn();
    const onCountBodyRender = jest.fn();

    const { user } = renderWithRouter(
      <TestDashboardHarness
        dashboard={parsed}
        isEditing
        onCountBodyRender={onCountBodyRender}
        onDashboardChange={onDashboardChange}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'dashboard.widget.hotspots_removed.title' }),
    ).toBeInTheDocument();

    const actionButtons = screen.getAllByRole('button', { name: 'dashboard.widget_actions' });
    expect(actionButtons).toHaveLength(2);

    // Edit and Delete remain available on the V0 layout (Edit will open as replace/create-new).
    await user.click(actionButtons[0]);
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'dashboard.edit_widget' })).toBeInTheDocument();
    const deleteItem = screen.getByRole('menuitem', { name: 'dashboard.delete_widget' });
    expect(deleteItem).toBeInTheDocument();

    // Deleting removes the hotspot widget and keeps the remaining layout in V0.
    await user.click(deleteItem);
    expect(onDashboardChange).toHaveBeenCalledWith(
      expect.objectContaining({
        version: 0,
        children: [
          {
            type: 'implicit',
            children: [expect.objectContaining({ key: 'coverage-count', type: 'count' })],
          },
        ],
      }),
    );
  });
});
