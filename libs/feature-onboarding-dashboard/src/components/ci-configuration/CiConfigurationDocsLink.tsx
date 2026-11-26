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

import { LinkStandalone } from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { SharedDocLink, useSharedDocUrl } from '~adapters/helpers/docs';
import { IS_CI_CONFIGURATION_GUIDE_AVAILABLE } from '~adapters/helpers/onboarding-actions';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { useOnboardingDashboardTracking } from '../telemetry/OnboardingDashboardTelemetry';

/**
 * Where to learn how to set CI up for many projects, whether the server can do it or not. Only
 * where the documentation has such a guide.
 */
export function CiConfigurationDocsLink() {
  const { formatMessage } = useIntl();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const docUrl = useSharedDocUrl(SharedDocLink.CIConfigurationForManyProjects);

  if (!IS_CI_CONFIGURATION_GUIDE_AVAILABLE) {
    return null;
  }

  return (
    <LinkStandalone
      enableOpenInNewTab
      onClick={() => {
        trackActionSelected(OnboardingDashboardAction.OpenCiConfigurationDocs);
      }}
      to={docUrl}
    >
      {formatMessage({ id: 'onboarding_dashboard.ci_configuration.docs.link' })}
    </LinkStandalone>
  );
}
