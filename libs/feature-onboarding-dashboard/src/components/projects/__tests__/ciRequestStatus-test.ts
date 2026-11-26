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

import {
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
} from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import {
  CiRequestPopoverFooter,
  getCiRequestPopoverContent,
  getCiRequestStatus,
} from '../ciRequestStatus';

const PREFIX = 'onboarding_dashboard.ci_configuration.status';
const SINCE = '2026-03-08T10:00:00Z';
const REQUEST_URL = 'https://example.com/acme/repo/-/merge_requests/7';

const { Closed, Merged, None, Open, Unknown } = CiConfigurationMergeRequestState;

function project(overrides: Partial<OnboardingProject> = {}): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Gitlab,
    analysisMode: OnboardingProjectAnalysisMode.None,
    key: 'key',
    name: 'name',
    scanStatus: OnboardingProjectScanStatus.NotScanned,
    ...overrides,
  };
}

function ci(
  state: CiConfigurationMergeRequestState,
  overrides: Partial<CiConfigurationProjectStatus> = {},
): CiConfigurationProjectStatus {
  return { projectKey: 'key', state, ...overrides };
}

describe('getCiRequestStatus', () => {
  it.each([
    ['not looked up', project(), undefined],
    ['none', project(), ci(None)],
    ['unknown', project(), ci(Unknown)],
    [
      'open, on a project that was analyzed',
      project({ scanStatus: OnboardingProjectScanStatus.Scanned }),
      ci(Open, { mergeRequestUrl: REQUEST_URL }),
    ],
    [
      'merged, on a platform that is not GitHub or GitLab',
      project({ alm: OnboardingDevopsPlatform.Bitbucket }),
      ci(Merged),
    ],
    ['closed, on a project bound to nothing', project({ alm: null }), ci(Closed)],
  ])('has nothing to show when the request is %s', (_, notScanned, status) => {
    expect(getCiRequestStatus(notScanned, status)).toBeUndefined();
  });

  it.each([
    [
      'an open request on GitLab',
      ci(Open, { mergeRequestUrl: REQUEST_URL, provider: 'GITLAB', stateSince: SINCE }),
      { requestKind: 'merge_request', since: SINCE, state: Open, url: REQUEST_URL },
    ],
    [
      'an open request on GitHub',
      ci(Open, { mergeRequestUrl: REQUEST_URL, provider: 'GITHUB', stateSince: SINCE }),
      { requestKind: 'pull_request', since: SINCE, state: Open, url: REQUEST_URL },
    ],
    [
      'a merged request, whose platform is not named',
      ci(Merged, { mergeRequestUrl: REQUEST_URL, stateSince: SINCE }),
      { requestKind: 'merge_request', since: SINCE, state: Merged, url: REQUEST_URL },
    ],
    [
      'a closed request on GitHub',
      ci(Closed, { provider: 'GITHUB', stateSince: SINCE }),
      { requestKind: 'pull_request', since: SINCE, state: Closed, url: undefined },
    ],
    [
      'a closed request whose platform is null',
      ci(Closed, { provider: null, stateSince: SINCE }),
      { requestKind: 'merge_request', since: SINCE, state: Closed, url: undefined },
    ],
  ])('reads %s', (_, status, expected) => {
    expect(getCiRequestStatus(project(), status)).toEqual(expected);
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is empty', ''],
    ['is not a web address', 'javascript:alert(1)'],
  ])('leaves the address out when it %s', (_, mergeRequestUrl) => {
    expect(
      getCiRequestStatus(project(), ci(Open, { mergeRequestUrl, stateSince: SINCE }))?.url,
    ).toBeUndefined();
  });

  it.each([
    ['is absent', undefined],
    ['is null', null],
    ['cannot be read', 'not a date'],
  ])('leaves the age out when the date %s', (_, stateSince) => {
    for (const state of [Open, Merged, Closed]) {
      expect(getCiRequestStatus(project(), ci(state, { stateSince }))?.since).toBeUndefined();
    }
  });
});

describe('getCiRequestPopoverContent', () => {
  it.each([
    [
      Open,
      'merge_request',
      {
        descriptionKey: `${PREFIX}.open.hint`,
        footer: CiRequestPopoverFooter.ViewRequest,
        sinceKey: `${PREFIX}.open.since`,
        titleKey: `${PREFIX}.open.merge_request`,
      },
    ],
    [
      Open,
      'pull_request',
      {
        descriptionKey: `${PREFIX}.open.hint`,
        footer: CiRequestPopoverFooter.ViewRequest,
        sinceKey: `${PREFIX}.open.since`,
        titleKey: `${PREFIX}.open.pull_request`,
      },
    ],
    [
      Merged,
      'merge_request',
      {
        descriptionKey: `${PREFIX}.merged.hint.merge_request`,
        footer: CiRequestPopoverFooter.Troubleshoot,
        sinceKey: `${PREFIX}.merged.since`,
        titleKey: `${PREFIX}.merged.title`,
      },
    ],
    [
      Merged,
      'pull_request',
      {
        descriptionKey: `${PREFIX}.merged.hint.pull_request`,
        footer: CiRequestPopoverFooter.Troubleshoot,
        sinceKey: `${PREFIX}.merged.since`,
        titleKey: `${PREFIX}.merged.title`,
      },
    ],
    [
      Closed,
      'merge_request',
      {
        descriptionKey: `${PREFIX}.closed.hint`,
        footer: CiRequestPopoverFooter.SetUpCi,
        sinceKey: `${PREFIX}.closed.since`,
        titleKey: `${PREFIX}.closed.title`,
      },
    ],
    [
      Closed,
      'pull_request',
      {
        descriptionKey: `${PREFIX}.closed.hint`,
        footer: CiRequestPopoverFooter.SetUpCi,
        sinceKey: `${PREFIX}.closed.since`,
        titleKey: `${PREFIX}.closed.title`,
      },
    ],
  ] as const)(
    'says, for a request that is %s on %s, what it means',
    (state, requestKind, expected) => {
      expect(getCiRequestPopoverContent({ requestKind, state })).toEqual(expected);
    },
  );
});
