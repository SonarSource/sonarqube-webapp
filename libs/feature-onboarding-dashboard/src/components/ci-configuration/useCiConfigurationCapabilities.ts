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

import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import { useCiConfigurationCapabilitiesQuery } from '~shared/queries/ci-configuration';

const NO_CAPABILITIES = { providers: [], runs: false, status: false };

/**
 * What the server lets this dashboard do. Everything is off until the server says otherwise, and
 * stays off when it cannot be asked (an older server, a failure): this is not worth a toast.
 */
export function useCiConfigurationCapabilities() {
  const organizationKey = useOnboardingOrganizationKey();
  const { data } = useCiConfigurationCapabilitiesQuery(
    { organizationKey },
    {
      select: ({ providers, runs, status }) => ({
        providers: Array.isArray(providers) ? providers : [],
        runs: runs === true,
        status: status === true,
      }),
    },
  );

  return data ?? NO_CAPABILITIES;
}
