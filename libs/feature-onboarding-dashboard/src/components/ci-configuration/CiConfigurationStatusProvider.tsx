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

import { createContext, PropsWithChildren, ReactElement, useContext, useMemo } from 'react';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import { useCiConfigurationStatusQuery } from '~shared/queries/ci-configuration';
import {
  CiConfigurationProjectStatus,
  CiConfigurationStatusResponse,
} from '~shared/types/ci-configuration';
import { OnboardingProject } from '~shared/types/onboarding';
import { isCiConfigurationStatusRequested } from './ciConfigurationStatus';
import { useCiConfigurationCapabilities } from './useCiConfigurationCapabilities';

const NO_STATUSES: ReadonlyMap<string, CiConfigurationProjectStatus> = new Map();

const CiConfigurationStatusContext = createContext(NO_STATUSES);

function selectProjects({ projects }: CiConfigurationStatusResponse) {
  return projects;
}

interface Props {
  /** The projects of the page that is on screen. */
  projects: OnboardingProject[];
}

/**
 * Asks, in one request, for the merge request state of the projects of a page that can have one,
 * and hands it to the status cells of its rows. A failed or unavailable lookup leaves them empty.
 */
export function CiConfigurationStatusProvider({ children, projects }: PropsWithChildren<Props>) {
  const organizationKey = useOnboardingOrganizationKey();
  const { status: isStatusAvailable } = useCiConfigurationCapabilities();

  const projectKeys = useMemo(
    () => projects.filter(isCiConfigurationStatusRequested).map(({ key }) => key),
    [projects],
  );

  const { data } = useCiConfigurationStatusQuery(
    { organizationKey, projectKeys },
    { enabled: isStatusAvailable && projectKeys.length > 0, select: selectProjects },
  );

  const statuses = useMemo(
    () =>
      data === undefined ? NO_STATUSES : new Map(data.map((entry) => [entry.projectKey, entry])),
    [data],
  );

  return (
    <CiConfigurationStatusContext.Provider value={statuses}>
      {children}
    </CiConfigurationStatusContext.Provider>
  );
}

/** The `wrapPage` of the project tables: gives the rows of the page their merge request state. */
export function wrapPageWithCiConfigurationStatus(
  projects: OnboardingProject[],
  table: ReactElement,
) {
  return <CiConfigurationStatusProvider projects={projects}>{table}</CiConfigurationStatusProvider>;
}

/** The request state the lookup found for a project, when it was looked up and answered. */
export function useCiConfigurationProjectStatus(
  projectKey: string,
): CiConfigurationProjectStatus | undefined {
  return useContext(CiConfigurationStatusContext).get(projectKey);
}
