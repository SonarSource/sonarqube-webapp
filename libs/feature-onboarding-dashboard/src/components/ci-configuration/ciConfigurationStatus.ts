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

import { CiConfigurationMergeRequestState } from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';

/** The states worth showing; the others (none, unknown) leave the analysis status as it is. */
export type CiConfigurationVisibleState =
  | CiConfigurationMergeRequestState.Closed
  | CiConfigurationMergeRequestState.Merged
  | CiConfigurationMergeRequestState.Open;

export function isVisibleCiConfigurationState(
  state: CiConfigurationMergeRequestState,
): state is CiConfigurationVisibleState {
  return (
    state === CiConfigurationMergeRequestState.Open ||
    state === CiConfigurationMergeRequestState.Merged ||
    state === CiConfigurationMergeRequestState.Closed
  );
}

/** Whether a `stateSince` can be shown as a time ago: a backend that predates it sends none. */
export function isValidCiConfigurationStateSince(
  stateSince: string | null | undefined,
): stateSince is string {
  return typeof stateSince === 'string' && !Number.isNaN(new Date(stateSince).getTime());
}

const STATUS_PLATFORMS: ReadonlySet<OnboardingDevopsPlatform> = new Set([
  OnboardingDevopsPlatform.Github,
  OnboardingDevopsPlatform.Gitlab,
]);

/**
 * Only a GitLab or GitHub project that has never been scanned can have a request that is waiting
 * for its first analysis; asking about the others is wasted work for the server.
 */
export function isCiConfigurationStatusRequested({ alm, scanStatus }: OnboardingProject) {
  return (
    alm !== null &&
    STATUS_PLATFORMS.has(alm) &&
    scanStatus === OnboardingProjectScanStatus.NotScanned
  );
}
