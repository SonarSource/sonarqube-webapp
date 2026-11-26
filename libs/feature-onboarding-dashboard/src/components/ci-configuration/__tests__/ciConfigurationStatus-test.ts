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
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import {
  isValidCiConfigurationStateSince,
  isCiConfigurationStatusRequested,
  isVisibleCiConfigurationState,
} from '../ciConfigurationStatus';

function project(overrides: Partial<OnboardingProject>): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Gitlab,
    analysisMode: OnboardingProjectAnalysisMode.None,
    key: 'key',
    name: 'name',
    scanStatus: OnboardingProjectScanStatus.NotScanned,
    ...overrides,
  };
}

describe('isCiConfigurationStatusRequested', () => {
  it('is true for a GitLab project that was never scanned', () => {
    expect(isCiConfigurationStatusRequested(project({}))).toBe(true);
  });

  it('is true for a GitHub project that was never scanned', () => {
    expect(
      isCiConfigurationStatusRequested(project({ alm: OnboardingDevopsPlatform.Github })),
    ).toBe(true);
  });

  it.each([
    OnboardingDevopsPlatform.AzureDevops,
    OnboardingDevopsPlatform.Bitbucket,
    OnboardingDevopsPlatform.BitbucketCloud,
    null,
  ] as const)('is false for the platform %s', (alm) => {
    expect(isCiConfigurationStatusRequested(project({ alm }))).toBe(false);
  });

  it.each([OnboardingDevopsPlatform.Gitlab, OnboardingDevopsPlatform.Github] as const)(
    'is false once the %s project was scanned',
    (alm) => {
      expect(
        isCiConfigurationStatusRequested(
          project({ alm, scanStatus: OnboardingProjectScanStatus.Scanned }),
        ),
      ).toBe(false);
    },
  );
});

describe('isVisibleCiConfigurationState', () => {
  it.each([
    CiConfigurationMergeRequestState.Open,
    CiConfigurationMergeRequestState.Merged,
    CiConfigurationMergeRequestState.Closed,
  ])('shows %s', (state) => {
    expect(isVisibleCiConfigurationState(state)).toBe(true);
  });

  it.each([CiConfigurationMergeRequestState.None, CiConfigurationMergeRequestState.Unknown])(
    'shows nothing for %s',
    (state) => {
      expect(isVisibleCiConfigurationState(state)).toBe(false);
    },
  );
});

describe('isValidCiConfigurationStateSince', () => {
  it('accepts a date that can be read', () => {
    expect(isValidCiConfigurationStateSince('2026-03-08T10:00:00Z')).toBe(true);
  });

  it.each([undefined, null, '', 'not a date'])('refuses %s', (stateSince) => {
    expect(isValidCiConfigurationStateSince(stateSince)).toBe(false);
  });
});
