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

import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  OnboardingAlm,
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import {
  CiSelectionBlockedReason,
  CiSelectionContext,
  getCiProvider,
  getCiSelectableProjects,
  getCiSelectionBlockedMessageKey,
  getCiSelectionBlockedReason,
  isCiSelectable,
} from '../ciConfigurationEligibility';

function mockProject(overrides: Partial<OnboardingProject> = {}): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Gitlab,
    analysisMode: OnboardingProjectAnalysisMode.None,
    key: 'web-core',
    name: 'web-core',
    scanStatus: OnboardingProjectScanStatus.NotScanned,
    ...overrides,
  };
}

const GITHUB_PROJECT = mockProject({ alm: OnboardingDevopsPlatform.Github, key: 'on-github' });

const GITLAB_ONLY: CiSelectionContext = { offeredProviders: [CiConfigurationProvider.Gitlab] };
const BOTH: CiSelectionContext = {
  offeredProviders: [CiConfigurationProvider.Gitlab, CiConfigurationProvider.Github],
};

it('accepts a GitLab project that was never analyzed', () => {
  const project = mockProject();

  expect(getCiSelectionBlockedReason(project, GITLAB_ONLY)).toBeUndefined();
  expect(isCiSelectable(project, GITLAB_ONLY)).toBe(true);
});

it('accepts a GitHub project that was never analyzed once the server runs on GitHub', () => {
  expect(getCiSelectionBlockedReason(GITHUB_PROJECT, BOTH)).toBeUndefined();
  expect(isCiSelectable(GITHUB_PROJECT, BOTH)).toBe(true);
});

it('refuses a GitHub project while the server does not run on GitHub', () => {
  expect(getCiSelectionBlockedReason(GITHUB_PROJECT, GITLAB_ONLY)).toBe(
    CiSelectionBlockedReason.NotSupported,
  );
  expect(
    getCiSelectionBlockedReason(mockProject(), {
      offeredProviders: [CiConfigurationProvider.Github],
    }),
  ).toBe(CiSelectionBlockedReason.NotSupported);
});

it.each<OnboardingAlm | null>([
  OnboardingDevopsPlatform.Bitbucket,
  OnboardingDevopsPlatform.BitbucketCloud,
  OnboardingDevopsPlatform.AzureDevops,
  null,
])('refuses a project bound to %s: no platform of the server', (alm) => {
  const project = mockProject({ alm });

  expect(getCiProvider(project)).toBeUndefined();
  expect(getCiSelectionBlockedReason(project, BOTH)).toBe(CiSelectionBlockedReason.NotSupported);
  expect(isCiSelectable(project, BOTH)).toBe(false);
});

it('maps the platform of a project to the provider of the run', () => {
  expect(getCiProvider(mockProject())).toBe(CiConfigurationProvider.Gitlab);
  expect(getCiProvider(GITHUB_PROJECT)).toBe(CiConfigurationProvider.Github);
});

it('refuses a project that has been scanned', () => {
  expect(
    getCiSelectionBlockedReason(
      mockProject({ scanStatus: OnboardingProjectScanStatus.Scanned }),
      GITLAB_ONLY,
    ),
  ).toBe(CiSelectionBlockedReason.AlreadyAnalyzed);
});

it.each([OnboardingProjectAnalysisMode.Ci, OnboardingProjectAnalysisMode.Automatic])(
  'refuses a project that already has the %s analysis mode',
  (analysisMode) => {
    expect(getCiSelectionBlockedReason(mockProject({ analysisMode }), GITLAB_ONLY)).toBe(
      CiSelectionBlockedReason.AlreadyAnalyzed,
    );
  },
);

it('reports that the platform is not supported before that the project was analyzed', () => {
  expect(
    getCiSelectionBlockedReason(
      mockProject({
        alm: OnboardingDevopsPlatform.Github,
        scanStatus: OnboardingProjectScanStatus.Scanned,
      }),
      GITLAB_ONLY,
    ),
  ).toBe(CiSelectionBlockedReason.NotSupported);
});

describe('with a selection', () => {
  it('refuses the projects of the other platform, and only those', () => {
    const selectedOnGitlab = { ...BOTH, selectedProvider: CiConfigurationProvider.Gitlab };
    const selectedOnGithub = { ...BOTH, selectedProvider: CiConfigurationProvider.Github };

    expect(getCiSelectionBlockedReason(GITHUB_PROJECT, selectedOnGitlab)).toBe(
      CiSelectionBlockedReason.OtherPlatform,
    );
    expect(getCiSelectionBlockedReason(mockProject(), selectedOnGitlab)).toBeUndefined();
    expect(getCiSelectionBlockedReason(mockProject(), selectedOnGithub)).toBe(
      CiSelectionBlockedReason.OtherPlatform,
    );
    expect(getCiSelectionBlockedReason(GITHUB_PROJECT, selectedOnGithub)).toBeUndefined();
  });

  it('reports that the project was analyzed before that it is on the other platform', () => {
    expect(
      getCiSelectionBlockedReason(
        mockProject({ scanStatus: OnboardingProjectScanStatus.Scanned }),
        { ...BOTH, selectedProvider: CiConfigurationProvider.Github },
      ),
    ).toBe(CiSelectionBlockedReason.AlreadyAnalyzed);
  });
});

describe('getCiSelectableProjects', () => {
  const gitlabA = mockProject({ key: 'gl-a' });
  const gitlabB = mockProject({ key: 'gl-b' });
  const githubC = mockProject({ alm: OnboardingDevopsPlatform.Github, key: 'gh-c' });
  const analyzed = mockProject({ key: 'done', scanStatus: OnboardingProjectScanStatus.Scanned });

  it('keeps the platform of the first eligible project when nothing is selected', () => {
    expect(getCiSelectableProjects([analyzed, githubC, gitlabA, gitlabB], BOTH)).toEqual([githubC]);
    expect(getCiSelectableProjects([gitlabA, githubC, gitlabB], BOTH)).toEqual([gitlabA, gitlabB]);
  });

  it('keeps the platform of the selection', () => {
    expect(
      getCiSelectableProjects([gitlabA, githubC, gitlabB], {
        ...BOTH,
        selectedProvider: CiConfigurationProvider.Github,
      }),
    ).toEqual([githubC]);
  });

  it('is empty when no project is eligible', () => {
    expect(getCiSelectableProjects([analyzed], BOTH)).toEqual([]);
    expect(getCiSelectableProjects([], BOTH)).toEqual([]);
  });
});

describe('getCiSelectionBlockedMessageKey', () => {
  const prefix = 'onboarding_dashboard.ci_configuration.selection.blocked';

  it('names GitLab only when it is the only platform', () => {
    expect(
      getCiSelectionBlockedMessageKey(CiSelectionBlockedReason.NotSupported, GITLAB_ONLY),
    ).toBe(`${prefix}.not_gitlab`);
  });

  it('names both platforms when the server runs on both', () => {
    expect(getCiSelectionBlockedMessageKey(CiSelectionBlockedReason.NotSupported, BOTH)).toBe(
      `${prefix}.unsupported_platform`,
    );
  });

  it('has a message for the other reasons', () => {
    expect(getCiSelectionBlockedMessageKey(CiSelectionBlockedReason.AlreadyAnalyzed, BOTH)).toBe(
      `${prefix}.already_analyzed`,
    );
    expect(getCiSelectionBlockedMessageKey(CiSelectionBlockedReason.OtherPlatform, BOTH)).toBe(
      `${prefix}.other_platform`,
    );
  });
});
