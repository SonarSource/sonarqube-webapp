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

import { DropdownMenu, Layout } from '@sonarsource/echoes-react';
import { FormattedMessage } from 'react-intl';
import { useCurrentUser } from '~adapters/helpers/users';
import { getSecurityAlertsUrl } from '~shared/helpers/security-alerts-urls';
import { isDefined } from '~shared/helpers/types';
import { useArchitectureEnterpriseAvailability } from '~shared/hooks/useArchitectureEnterpriseAvailability';
import { Extension } from '~shared/types/common';
import { addons } from '~sq-server-addons/index';
import withAppStateContext from '~sq-server-commons/context/app-state/withAppStateContext';
import { useAvailableFeatures } from '~sq-server-commons/context/available-features/withAvailableFeatures';
import { AppState } from '~sq-server-commons/types/appstate';
import { Feature } from '~sq-server-commons/types/features';

const renderGlobalPageLink = ({ key, name }: Extension) => {
  return (
    <DropdownMenu.ItemLink key={key} to={`/extension/${key}`}>
      {name}
    </DropdownMenu.ItemLink>
  );
};

function GlobalNavMore({ appState: { globalPages = [] } }: Readonly<{ appState: AppState }>) {
  const withoutPortfolios = globalPages.filter((page) => page.key !== 'governance/portfolios');
  const isScaEnabled = useAvailableFeatures().hasFeature(Feature.Sca);
  const { isLoggedIn } = useCurrentUser();
  // Both pages require authentication, so hide their entries from anonymous users.
  const showSecurityAlerts = isLoggedIn && isScaEnabled && isDefined(addons.securityAlerts);
  const vortexDashboard = isLoggedIn ? addons.vortexDashboard : undefined;
  const ArchitectureGlobalNavItem = addons.architecture?.ArchitectureGlobalNavItem;
  const { isArchitectureEnterpriseActive } = useArchitectureEnterpriseAvailability();
  const showArchitecture = isDefined(ArchitectureGlobalNavItem) && isArchitectureEnterpriseActive;

  if (
    withoutPortfolios.length === 0 &&
    !showSecurityAlerts &&
    !vortexDashboard &&
    !showArchitecture
  ) {
    return null;
  }

  return (
    <Layout.GlobalNavigation.DropdownItem
      id="moreMenuDropdown"
      items={
        <>
          {showSecurityAlerts && (
            <DropdownMenu.ItemLink to={getSecurityAlertsUrl()}>
              <FormattedMessage id="security_alerts.page" />
            </DropdownMenu.ItemLink>
          )}
          {vortexDashboard && (
            <DropdownMenu.ItemLink to={vortexDashboard.VORTEX_DASHBOARD_PATH}>
              <FormattedMessage id="vortex_dashboard.nav_item" />
            </DropdownMenu.ItemLink>
          )}
          {showArchitecture && <ArchitectureGlobalNavItem />}
          {withoutPortfolios.map(renderGlobalPageLink)}
        </>
      }
    >
      <FormattedMessage id="more" />
    </Layout.GlobalNavigation.DropdownItem>
  );
}

export default withAppStateContext(GlobalNavMore);
