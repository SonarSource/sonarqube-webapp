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

import { SharedDocLink } from '~adapters/helpers/docs';
import {
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
} from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectGateStatus,
  OnboardingProjectScanHealth,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { CiRequestStatus } from '../ciRequestStatus';
import {
  getAnalysisTokenDocLink,
  getPipelinesUrl,
  getProjectRowActionLabelKey,
  getProjectRowActions,
  ProjectRowAction,
} from '../projectRowActions';

function mockProject(overrides: Partial<OnboardingProject> = {}): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Github,
    analysisMode: OnboardingProjectAnalysisMode.Ci,
    gateStatus: OnboardingProjectGateStatus.Passed,
    key: 'web-core',
    name: 'web-core',
    scanHealth: OnboardingProjectScanHealth.Healthy,
    scanStatus: OnboardingProjectScanStatus.Scanned,
    ...overrides,
  };
}

it('offers the first-scan actions for a project that has not been scanned yet', () => {
  expect(
    getProjectRowActions(mockProject({ scanStatus: OnboardingProjectScanStatus.NotScanned })),
  ).toEqual([ProjectRowAction.ConfigureCi, ProjectRowAction.RestoreAccess]);
});

it('also offers to bind an unscanned project that no repository is bound to', () => {
  expect(
    getProjectRowActions(
      mockProject({ alm: null, scanStatus: OnboardingProjectScanStatus.NotScanned }),
    ),
  ).toEqual([
    ProjectRowAction.ConfigureCi,
    ProjectRowAction.RestoreAccess,
    ProjectRowAction.BindProject,
  ]);
});

it('does not offer to bind an unbound project that has already been scanned', () => {
  // Binding only shows up as a first-scan step: an analysed project is onboarded already, so the
  // menu keeps to the actions of its analysis mode.
  expect(
    getProjectRowActions(
      mockProject({ alm: null, analysisMode: OnboardingProjectAnalysisMode.Automatic }),
    ),
  ).not.toContain(ProjectRowAction.BindProject);
});

it('offers the re-run and upgrade actions for a project scanned by automatic analysis', () => {
  expect(
    getProjectRowActions(mockProject({ analysisMode: OnboardingProjectAnalysisMode.Automatic })),
  ).toEqual([
    ProjectRowAction.ConfigureCi,
    ProjectRowAction.RerunAutomaticAnalysis,
    ProjectRowAction.RestoreAccess,
  ]);
});

it('offers only guidance for a project scanned by CI', () => {
  expect(
    getProjectRowActions(mockProject({ analysisMode: OnboardingProjectAnalysisMode.Ci })),
  ).toEqual([ProjectRowAction.HowToRunNewScan]);
});

it('offers nothing for a scanned project with no CI/automatic analysis mode', () => {
  expect(
    getProjectRowActions(mockProject({ analysisMode: OnboardingProjectAnalysisMode.None })),
  ).toEqual([]);
});

it('ignores scan health while PROJECT_HEALTH_FEATURE_ENABLED is off — the backend does not send it yet', () => {
  // Once the flag flips on, a failed scan is meant to override with the empty fallback; today it
  // must not change the outcome at all.
  expect(
    getProjectRowActions(mockProject({ scanHealth: OnboardingProjectScanHealth.Failed })),
  ).toEqual([ProjectRowAction.HowToRunNewScan]);
});

const PREFIX = 'onboarding_dashboard.projects.action';
const { Closed, Merged, None, Open, Unknown } = CiConfigurationMergeRequestState;
const REQUEST_URL = 'https://gitlab.example.com/acme/web-core/-/merge_requests/7';

const NOT_SCANNED = mockProject({ scanStatus: OnboardingProjectScanStatus.NotScanned });
const NOT_SCANNED_UNBOUND: OnboardingProject = { ...NOT_SCANNED, alm: null };

function ci(state: CiConfigurationMergeRequestState): CiConfigurationProjectStatus {
  return { mergeRequestUrl: REQUEST_URL, projectKey: 'web-core', state };
}

describe('the menu of a project never scanned, by request state', () => {
  it.each([
    [
      Open,
      NOT_SCANNED,
      [
        ProjectRowAction.ReviewRequest,
        ProjectRowAction.ConfigureCi,
        ProjectRowAction.RestoreAccess,
      ],
    ],
    [
      Merged,
      NOT_SCANNED,
      [
        ProjectRowAction.CheckPipeline,
        ProjectRowAction.AddAnalysisToken,
        ProjectRowAction.RestoreAccess,
      ],
    ],
    [
      Closed,
      NOT_SCANNED,
      [
        ProjectRowAction.ConfigureCi,
        ProjectRowAction.ViewClosedRequest,
        ProjectRowAction.RestoreAccess,
      ],
    ],
  ])('offers, for a request that is %s, the actions in their order', (state, project, expected) => {
    expect(getProjectRowActions(project, ci(state))).toEqual(expected);
  });

  it('is the usual menu for a project bound to nothing, which has no request to show', () => {
    expect(getProjectRowActions(NOT_SCANNED_UNBOUND, ci(Open))).toEqual([
      ProjectRowAction.ConfigureCi,
      ProjectRowAction.RestoreAccess,
      ProjectRowAction.BindProject,
    ]);
  });

  it.each([
    ['not looked up', undefined],
    ['none', ci(None)],
    ['unknown', ci(Unknown)],
  ])('is the usual menu when the request is %s', (_, status) => {
    expect(getProjectRowActions(NOT_SCANNED, status)).toEqual([
      ProjectRowAction.ConfigureCi,
      ProjectRowAction.RestoreAccess,
    ]);
  });

  it('is the usual menu on a platform that has no request to show', () => {
    expect(
      getProjectRowActions({ ...NOT_SCANNED, alm: OnboardingDevopsPlatform.Bitbucket }, ci(Open)),
    ).toEqual([ProjectRowAction.ConfigureCi, ProjectRowAction.RestoreAccess]);
  });

  it('leaves the menu of an analysed project as it is, whatever the request', () => {
    expect(getProjectRowActions(mockProject(), ci(Open))).toEqual([
      ProjectRowAction.HowToRunNewScan,
    ]);
  });
});

describe('getProjectRowActionLabelKey', () => {
  const request = (
    state: CiRequestStatus['state'],
    requestKind: CiRequestStatus['requestKind'],
  ): CiRequestStatus => ({ requestKind, state });

  it.each([
    [
      ProjectRowAction.ReviewRequest,
      request(Open, 'merge_request'),
      'review_request.merge_request',
    ],
    [ProjectRowAction.ReviewRequest, request(Open, 'pull_request'), 'review_request.pull_request'],
    [
      ProjectRowAction.ViewClosedRequest,
      request(Closed, 'merge_request'),
      'view_closed_request.merge_request',
    ],
    [
      ProjectRowAction.ViewClosedRequest,
      request(Closed, 'pull_request'),
      'view_closed_request.pull_request',
    ],
    [ProjectRowAction.ConfigureCi, request(Open, 'merge_request'), 'set_up_ci_manually'],
    [ProjectRowAction.ConfigureCi, request(Closed, 'pull_request'), 'set_up_ci_again'],
    [ProjectRowAction.ConfigureCi, undefined, 'configure_ci'],
    [ProjectRowAction.CheckPipeline, request(Merged, 'merge_request'), 'check_pipeline'],
    [ProjectRowAction.AddAnalysisToken, request(Merged, 'pull_request'), 'add_analysis_token'],
    [ProjectRowAction.RestoreAccess, request(Open, 'merge_request'), 'restore_access'],
  ])('labels %s for %o as %s', (action, projectRequest, key) => {
    expect(getProjectRowActionLabelKey(action, projectRequest)).toBe(`${PREFIX}.${key}`);
  });
});

describe('getPipelinesUrl', () => {
  it.each([
    [
      'a GitLab merge request',
      'merge_request',
      'https://gitlab.com/acme/web-core/-/merge_requests/7',
      'https://gitlab.com/acme/web-core/-/pipelines',
    ],
    [
      'a GitLab merge request in subgroups',
      'merge_request',
      'https://gitlab.com/group/sub/proj/-/merge_requests/12',
      'https://gitlab.com/group/sub/proj/-/pipelines',
    ],
    [
      'a self-managed GitLab merge request with a port and subgroups',
      'merge_request',
      'http://gitlab.internal:8929/group/sub/sub2/proj/-/merge_requests/3',
      'http://gitlab.internal:8929/group/sub/sub2/proj/-/pipelines',
    ],
    [
      'a GitHub pull request of an organization',
      'pull_request',
      'https://github.com/org/repo/pull/3',
      'https://github.com/org/repo/actions',
    ],
    [
      'a GitLab merge request in subgroups, on a self-managed host',
      'merge_request',
      'https://git.example.org/group/sub/group/repo/-/merge_requests/12/diffs?foo=1',
      'https://git.example.org/group/sub/group/repo/-/pipelines',
    ],
    [
      'a GitHub pull request',
      'pull_request',
      'https://github.com/acme/web-core/pull/12',
      'https://github.com/acme/web-core/actions',
    ],
    [
      'a GitHub Enterprise Server pull request',
      'pull_request',
      'https://ghe.example.com:8443/acme/web-core/pull/3/files',
      'https://ghe.example.com:8443/acme/web-core/actions',
    ],
  ] as const)('derives the pipelines of %s', (_, requestKind, url, expected) => {
    expect(getPipelinesUrl({ requestKind, state: Merged, url })).toBe(expected);
  });

  it.each([
    ['no address', 'merge_request', undefined],
    [
      'a GitLab address that is not a merge request',
      'merge_request',
      'https://gitlab.com/acme/web-core',
    ],
    [
      'a GitLab address with a merge request number that is not one',
      'merge_request',
      'https://gitlab.com/a/b/-/merge_requests/abc',
    ],
    [
      'a GitHub address on a GitLab request',
      'merge_request',
      'https://github.com/acme/web-core/pull/12',
    ],
    [
      'a GitLab address on a GitHub request',
      'pull_request',
      'https://gitlab.com/acme/web-core/-/merge_requests/7',
    ],
    ['a GitHub address without a repository', 'pull_request', 'https://github.com/pull/12'],
    [
      'an address that is not a web one',
      'pull_request',
      'javascript:alert(1)//acme/web-core/pull/12',
    ],
  ] as const)('derives nothing from %s', (_, requestKind, url) => {
    expect(getPipelinesUrl({ requestKind, state: Merged, url })).toBeUndefined();
  });
});

describe('getAnalysisTokenDocLink', () => {
  it.each([
    [
      'a GitLab merge request',
      { requestKind: 'merge_request', state: Merged },
      'CIAnalysisTokenGitLab',
    ],
    [
      'a GitHub pull request',
      { requestKind: 'pull_request', state: Merged },
      'CIAnalysisTokenGitHub',
    ],
    ['no request at all', undefined, 'CIAnalysisSetup'],
  ] as const)('leads to the right guide for %s', (_, request, link) => {
    expect(getAnalysisTokenDocLink(request)).toBe(SharedDocLink[link]);
  });
});
