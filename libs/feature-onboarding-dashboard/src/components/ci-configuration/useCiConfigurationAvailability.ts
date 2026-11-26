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

import { useMemo } from 'react';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingCiPlatformsQuery } from '~adapters/queries/onboarding';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import { OnboardingCiPlatforms, OnboardingDopSetting } from '~shared/types/onboarding';
import { getCiProviderPlatform } from './ciConfigurationEligibility';
import { useCiConfigurationCapabilities } from './useCiConfigurationCapabilities';

const NO_SETTINGS: OnboardingDopSetting[] = [];

const NO_PLATFORMS: OnboardingCiPlatforms = {};

const PROVIDERS = [CiConfigurationProvider.Gitlab, CiConfigurationProvider.Github];

/**
 * Whether the server can open the merge requests and pull requests of several projects, for this
 * reader, and on which platforms: the ones the server lists and that the product can configure CI
 * on.
 */
export function useCiConfigurationAvailability() {
  const canCreateProjects = useCanCreateProjects();
  const { providers, runs } = useCiConfigurationCapabilities();
  const { data: platforms = NO_PLATFORMS } = useOnboardingCiPlatformsQuery();

  const settingsByProvider = useMemo(() => {
    const settings: Record<CiConfigurationProvider, readonly OnboardingDopSetting[]> = {
      [CiConfigurationProvider.Github]: NO_SETTINGS,
      [CiConfigurationProvider.Gitlab]: NO_SETTINGS,
    };

    for (const provider of PROVIDERS) {
      settings[provider] = platforms[getCiProviderPlatform(provider)] ?? NO_SETTINGS;
    }

    return settings;
  }, [platforms]);

  const offeredProviders = useMemo(
    () =>
      runs && canCreateProjects
        ? PROVIDERS.filter(
            (provider) =>
              providers.includes(provider) &&
              platforms[getCiProviderPlatform(provider)] !== undefined,
          )
        : [],
    [canCreateProjects, platforms, providers, runs],
  );

  return {
    isAvailable: offeredProviders.length > 0,
    offeredProviders,
    settingsByProvider,
  };
}
