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

import { DropdownMenu } from '@sonarsource/echoes-react';
import userEvent from '@testing-library/user-event';
import { byRole, byText } from '~shared/helpers/testSelector';
import { useArchitectureEnterpriseAvailability } from '~shared/hooks/useArchitectureEnterpriseAvailability';
import { addons } from '~sq-server-addons/index';
import {
  mockAppState,
  mockCurrentUser,
  mockLoggedInUser,
} from '~sq-server-commons/helpers/testMocks';
import { renderApp } from '~sq-server-commons/helpers/testReactTestingUtils';
import { AppState } from '~sq-server-commons/types/appstate';
import { Feature } from '~sq-server-commons/types/features';
import { CurrentUser } from '~sq-server-commons/types/users';
import GlobalNavMore from '../GlobalNavMore';

jest.mock('~sq-server-addons/index', () => ({
  addons: {},
}));

jest.mock('~shared/hooks/useArchitectureEnterpriseAvailability', () => ({
  useArchitectureEnterpriseAvailability: jest.fn(),
}));

const VORTEX_ADDON = {
  VORTEX_DASHBOARD_PATH: '/vortex_dashboard',
};

const ARCHITECTURE_ADDON = {
  ArchitectureGlobalNavItem: () => (
    <DropdownMenu.ItemLink to="/architecture/cross_project">
      navigation.project.group.architecture
    </DropdownMenu.ItemLink>
  ),
};

beforeEach(() => {
  jest.mocked(addons).vortexDashboard = undefined;
  jest.mocked(addons).securityAlerts = undefined;
  jest.mocked(addons).architecture = undefined;
  jest.mocked(useArchitectureEnterpriseAvailability).mockReturnValue({
    isArchitectureEnterpriseActive: false,
    isArchitectureEnterpriseAvailable: false,
    isLoading: false,
  });
});

it('renders nothing when there are no items to display', () => {
  renderGlobalNavMore();

  expect(byText('more').query()).not.toBeInTheDocument();
});

it('renders nothing when only the portfolios extension is present', () => {
  renderGlobalNavMore(
    mockAppState({ globalPages: [{ key: 'governance/portfolios', name: 'Portfolios' }] }),
  );

  expect(byText('more').query()).not.toBeInTheDocument();
});

it('renders plugin global pages', async () => {
  renderGlobalNavMore(mockAppState({ globalPages: [{ key: 'foo', name: 'Foo' }] }));

  await userEvent.setup().click(await byText('more').find());

  expect(byRole('menuitem', { name: 'Foo' }).get()).toHaveAttribute('href', '/extension/foo');
  expect(byText('vortex_dashboard.nav_item').query()).not.toBeInTheDocument();
  expect(byText('security_alerts.page').query()).not.toBeInTheDocument();
  expect(byText('navigation.project.group.architecture').query()).not.toBeInTheDocument();
});

it('renders Security Alerts when SCA is enabled', async () => {
  (jest.mocked(addons).securityAlerts as unknown) = {};

  renderGlobalNavMore(mockAppState({ globalPages: [] }), [Feature.Sca]);

  await userEvent.setup().click(await byText('more').find());

  expect(byRole('menuitem', { name: 'security_alerts.page' }).get()).toHaveAttribute(
    'href',
    '/security_alerts?statuses=OPEN',
  );
});

it('hides Security Alerts when SCA is disabled', () => {
  (jest.mocked(addons).securityAlerts as unknown) = {};

  renderGlobalNavMore();

  expect(byText('more').query()).not.toBeInTheDocument();
});

it('renders Vortex', async () => {
  (jest.mocked(addons).vortexDashboard as unknown) = VORTEX_ADDON;

  renderGlobalNavMore();

  await userEvent.setup().click(await byText('more').find());

  expect(byRole('menuitem', { name: 'vortex_dashboard.nav_item' }).get()).toHaveAttribute(
    'href',
    '/vortex_dashboard',
  );
});

it('hides Security Alerts and Vortex for anonymous users', () => {
  (jest.mocked(addons).securityAlerts as unknown) = {};
  (jest.mocked(addons).vortexDashboard as unknown) = VORTEX_ADDON;

  renderGlobalNavMore(mockAppState({ globalPages: [] }), [Feature.Sca], mockCurrentUser());

  expect(byText('more').query()).not.toBeInTheDocument();
});

it('renders Architecture when enterprise architecture is active', async () => {
  (jest.mocked(addons).architecture as unknown) = ARCHITECTURE_ADDON;
  jest.mocked(useArchitectureEnterpriseAvailability).mockReturnValue({
    isArchitectureEnterpriseActive: true,
    isArchitectureEnterpriseAvailable: true,
    isLoading: false,
  });

  renderGlobalNavMore();

  await userEvent.setup().click(await byText('more').find());

  expect(
    byRole('menuitem', { name: 'navigation.project.group.architecture' }).get(),
  ).toHaveAttribute('href', '/architecture/cross_project');
});

it('hides Architecture when enterprise architecture is inactive', () => {
  (jest.mocked(addons).architecture as unknown) = ARCHITECTURE_ADDON;

  renderGlobalNavMore();

  expect(byText('more').query()).not.toBeInTheDocument();
});

function renderGlobalNavMore(
  appState: AppState = mockAppState({ globalPages: [] }),
  featureList: Feature[] = [],
  currentUser: CurrentUser = mockLoggedInUser(),
) {
  renderApp('/', <GlobalNavMore />, { appState, currentUser, featureList });
}
