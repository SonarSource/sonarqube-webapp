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

import { PointerEventsCheckLevel } from '@testing-library/user-event';
import { act, waitFor } from '@testing-library/react';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingCiPlatformsQuery } from '~adapters/queries/onboarding';
import { trackRequestedUrls } from '~shared/api/mocks/server';
import { mockLoggedInUser } from '~shared/helpers/mocks/users';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byRole, byText } from '~shared/helpers/testSelector';
import { CiConfigurationMergeRequestState } from '~shared/types/ci-configuration';
import { HttpStatus } from '~shared/types/request';
import { OnboardingDevopsPlatform, OnboardingProjectScanStatus } from '~shared/types/onboarding';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { AllProjectsCard } from '../../journey/projects/AllProjectsCard';
import {
  CiCapabilitiesSettledMarker,
  GITLAB_SETTING,
  mockCiProject,
  mockSqServerCiPlatforms,
  openConfigureProjectsModal,
  renderCiConfigurationFlow,
  setupCiConfigurationMocks,
  ui as flowUi,
} from './ciConfigurationTestSetup';

const mockTrackActionSelected = jest.fn<undefined, [unknown]>();

jest.mock('~adapters/helpers/useOnboardingDashboardTelemetry', () => ({
  useOnboardingDashboardTelemetry: () => ({
    trackActionBlocked: jest.fn(),
    trackActionSelected: mockTrackActionSelected,
    trackFilterChanged: jest.fn(),
    trackImportRequested: jest.fn(),
    trackStepSelected: jest.fn(),
    trackViewed: jest.fn(),
  }),
}));

jest.mock('~adapters/helpers/useCanCreateProjects', () => ({
  useCanCreateProjects: jest.fn(),
}));

jest.mock('~adapters/queries/onboarding', () => ({
  ...jest.requireActual<typeof import('~adapters/queries/onboarding')>(
    '~adapters/queries/onboarding',
  ),
  useOnboardingCiPlatformsQuery: jest.fn(),
  useOnboardingOrganizationKey: jest.fn().mockReturnValue('my-org'),
}));

// The product decides whether its documentation has the guide, so the flag is pinned per test.
let mockIsGuideAvailable = true;
jest.mock('~adapters/helpers/onboarding-actions', () => ({
  ...jest.requireActual<typeof import('~adapters/helpers/onboarding-actions')>(
    '~adapters/helpers/onboarding-actions',
  ),
  get IS_CI_CONFIGURATION_GUIDE_AVAILABLE() {
    return mockIsGuideAvailable;
  },
}));

const { ciConfigurationMock, onboardingMock } = setupCiConfigurationMocks();

const PREFIX = 'onboarding_dashboard.ci_configuration';
/** Far enough back, whatever the time it takes to run the suite, to always read as two days. */
const TWO_DAYS_AGO = new Date(Date.now() - 49 * 3600 * 1000).toISOString();
const AGE = /2 days? ago|.*2.*day/;
const GITHUB = 'GITHUB';
const MERGE_REQUEST_URL = 'https://gitlab.example.com/acme/gl-open/-/merge_requests/7';
const PULL_REQUEST_URL = 'https://github.com/acme/gh-open/pull/12';
const NOT_ANALYZED = 'onboarding_dashboard.projects.onboarding.not_scanned';
const ANALYZED = 'onboarding_dashboard.projects.onboarding.scanned';

/** A link into a new tab also names itself "open in new tab", so match on how the name starts. */
const nameStartingWith = (key: string) => new RegExp(`^${key.replaceAll('.', '\\.')}(?![\\w.])`);

/** Its name is the one of the badge with "details" next to it, which this ends at. */
const DETAILS_NAME = new RegExp(`^${PREFIX.replaceAll('.', '\\.')}\\.status\\.details`);

const ui = {
  /** The status badge of a row that has a request: a button that opens the popover. */
  detailsButton: byRole('button', { name: DETAILS_NAME }),
  popoverTitle: (title: string) => byRole('heading', { name: title }),
  text: (text: string | RegExp) => byText(text),
  openLink: byRole('link', { name: nameStartingWith(`${PREFIX}.item.merge_request`) }),
  pullRequestLink: byRole('link', {
    name: nameStartingWith(`${PREFIX}.item.merge_request.github`),
  }),
  troubleshootLink: byRole('link', { name: nameStartingWith(`${PREFIX}.status.troubleshoot`) }),
  setUpCiAgainLink: byRole('link', {
    name: nameStartingWith('onboarding_dashboard.projects.action.set_up_ci_again'),
  }),
  anyRequestLink: byRole('link', {
    name: new RegExp(`^${PREFIX.replaceAll('.', '\\.')}\\.item\\.`),
  }),
};

const ALL_PROJECTS_TABLE = byRole('table', { name: 'onboarding_dashboard.projects.title' });

/** Five projects that can have a request, one of each state, and two that cannot. */
function seedProjectsWithStates() {
  onboardingMock.setProjects([
    mockCiProject('gl-open'),
    mockCiProject('gl-merged'),
    mockCiProject('gl-closed'),
    mockCiProject('gl-none'),
    mockCiProject('gl-unknown'),
    mockCiProject('gh-c', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gl-done', { scanStatus: OnboardingProjectScanStatus.Scanned }),
  ]);
  ciConfigurationMock.setStatus('gl-open', CiConfigurationMergeRequestState.Open, {
    mergeRequestUrl: MERGE_REQUEST_URL,
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gl-merged', CiConfigurationMergeRequestState.Merged, {
    mergeRequestUrl: 'https://gitlab.example.com/acme/gl-merged/-/merge_requests/9',
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gl-closed', CiConfigurationMergeRequestState.Closed, {
    mergeRequestUrl: 'https://gitlab.example.com/acme/gl-closed/-/merge_requests/4',
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gl-unknown', CiConfigurationMergeRequestState.Unknown);
  ciConfigurationMock.setProvider('gh-c', GITHUB);
}

function renderAllProjects() {
  return renderWithRouter(
    <>
      <AllProjectsCard />
      <CiCapabilitiesSettledMarker />
    </>,
    {
      initialCurrentUser: mockLoggedInUser({ login: 'luke' }),
      userEventOptions: { delay: null, pointerEventsCheck: PointerEventsCheckLevel.Never },
    },
  );
}

async function renderModal() {
  const { user } = renderCiConfigurationFlow(['/'], {
    pointerEventsCheck: PointerEventsCheckLevel.Never,
  });
  await openConfigureProjectsModal(user);

  return user;
}

const TABLES = [
  {
    name: 'all projects table',
    render: async () => {
      const { user } = renderAllProjects();
      await ALL_PROJECTS_TABLE.find();

      return user;
    },
    table: ALL_PROJECTS_TABLE,
  },
  {
    name: 'configure projects modal',
    render: renderModal,
    table: flowUi.projectsTable,
  },
];

let tracking: ReturnType<typeof trackRequestedUrls>;

beforeEach(() => {
  mockIsGuideAvailable = true;
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  jest
    .mocked(useOnboardingCiPlatformsQuery)
    .mockReturnValue(mockSqServerCiPlatforms(GITLAB_SETTING));
  mockTrackActionSelected.mockClear();
  seedProjectsWithStates();
  tracking = trackRequestedUrls();
});

afterEach(() => {
  tracking.stopTracking();
});

describe.each(TABLES)('the status badge in the $name', ({ render, table }) => {
  const row = (name: string) => table.byRole('row', { name: new RegExp(name) });
  const detailsButton = (name: string) => row(name).byRole('button', { name: DETAILS_NAME });

  it('keeps the default status on every row, as a button only where a request has a state', async () => {
    await render();
    await detailsButton('gl-open').find();

    for (const name of ['gl-open', 'gl-merged', 'gl-closed', 'gl-none', 'gl-unknown', 'gh-c']) {
      expect(row(name).byText(NOT_ANALYZED).get()).toBeInTheDocument();
    }
    expect(row('gl-done').byText(ANALYZED).get()).toBeInTheDocument();
    expect(table.byRole('button', { name: DETAILS_NAME }).getAll()).toHaveLength(3);
    for (const name of ['gl-none', 'gl-unknown', 'gh-c', 'gl-done']) {
      expect(detailsButton(name).query()).not.toBeInTheDocument();
    }
  });

  it('shows the filled warning icon on the badge that opens, and on no other', async () => {
    await render();
    await detailsButton('gl-open').find();

    for (const name of ['gl-open', 'gl-merged', 'gl-closed']) {
      // The icon is decorative, so it only shows in the markup of the button.
      expect(detailsButton(name).get()).toContainHTML('aria-hidden="true"');
    }
    for (const name of ['gl-none', 'gl-unknown', 'gh-c']) {
      expect(row(name).byText(NOT_ANALYZED).get()).not.toContainHTML('aria-hidden="true"');
    }
  });

  it('has no column of its own for the request', async () => {
    await render();
    await detailsButton('gl-open').find();

    const headers = table.byRole('columnheader').getAll();
    const statusIndex = headers.findIndex(
      ({ textContent }) => textContent === 'onboarding_dashboard.projects.col.onboarding',
    );
    expect(statusIndex).toBeGreaterThan(-1);
    expect(headers[statusIndex + 1]).toHaveTextContent(
      'onboarding_dashboard.projects.col.analysis_mode',
    );
  });

  it('shows nothing of the request until the badge is opened', async () => {
    await render();
    await detailsButton('gl-open').find();

    expect(ui.popoverTitle(`${PREFIX}.status.open.merge_request`).query()).not.toBeInTheDocument();
    expect(row('gl-open').get()).not.toHaveTextContent(`${PREFIX}.status.open.hint`);
    expect(ui.anyRequestLink.query()).not.toBeInTheDocument();
  });

  it('explains an open merge request, and leads to it', async () => {
    const user = await render();

    await user.click(await detailsButton('gl-open').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.open.merge_request`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.open.hint`).get()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.open.since`).get()).toBeVisible();
    expect(ui.text(AGE).get()).toBeVisible();
    const link = ui.openLink.get();
    expect(link).toHaveAttribute('href', MERGE_REQUEST_URL);
    expect(link).toHaveAttribute('target', '_blank');

    await user.click(link);

    expect(mockTrackActionSelected.mock.lastCall?.[0]).toMatchObject({
      action: OnboardingDashboardAction.OpenCiConfigurationMergeRequest,
      project: { key: 'gl-open' },
    });
  });

  it('explains a merged request, and leads to the troubleshooting guide', async () => {
    const user = await render();

    await user.click(await detailsButton('gl-merged').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.merged.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.hint.merge_request`).get()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.since`).get()).toBeVisible();
    expect(ui.text(AGE).get()).toBeVisible();
    const link = ui.troubleshootLink.get();
    expect(link).toHaveAttribute('href', expect.stringContaining('/project-coverage/'));
    expect(link).toHaveAttribute('target', '_blank');
    expect(ui.anyRequestLink.query()).not.toBeInTheDocument();

    await user.click(link);

    expect(mockTrackActionSelected.mock.lastCall?.[0]).toMatchObject({
      action: OnboardingDashboardAction.OpenCiConfigurationTroubleshooting,
      project: { key: 'gl-merged' },
    });
  });

  it('leaves the troubleshooting guide out where the documentation has none', async () => {
    mockIsGuideAvailable = false;
    const user = await render();

    await user.click(await detailsButton('gl-merged').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.merged.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.hint.merge_request`).get()).toBeVisible();
    expect(ui.troubleshootLink.query()).not.toBeInTheDocument();
  });

  it('explains a closed request, and offers to set CI up again', async () => {
    const user = await render();

    await user.click(await detailsButton('gl-closed').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.closed.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.closed.hint`).get()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.closed.since`).get()).toBeVisible();
    expect(ui.text(AGE).get()).toBeVisible();
    const link = ui.setUpCiAgainLink.get();
    expect(link).toHaveAttribute('href', expect.stringContaining('gl-closed'));
    expect(link).toHaveAttribute('target', '_blank');

    await user.click(link);

    expect(mockTrackActionSelected.mock.lastCall?.[0]).toMatchObject({
      action: OnboardingDashboardAction.ConfigureCi,
      project: { key: 'gl-closed' },
    });
  });

  it('leaves out setting CI up again for a reader who cannot create projects', async () => {
    jest.mocked(useCanCreateProjects).mockReturnValue(false);
    const user = await render();

    await user.click(await detailsButton('gl-closed').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.closed.title`).find()).toBeVisible();
    expect(ui.setUpCiAgainLink.query()).not.toBeInTheDocument();
  });

  it('opens from the keyboard', async () => {
    const user = await render();
    const button = await detailsButton('gl-merged').find();

    act(() => {
      button.focus();
    });
    await user.keyboard('{Enter}');

    expect(await ui.popoverTitle(`${PREFIX}.status.merged.title`).find()).toBeVisible();
    expect(ui.troubleshootLink.get()).toBeVisible();
  });

  it('asks only about the GitLab projects that were never scanned, in one request', async () => {
    await render();
    await detailsButton('gl-open').find();

    expect(ciConfigurationMock.statusRequests).toEqual([
      ['gh-c', 'gl-closed', 'gl-merged', 'gl-none', 'gl-open', 'gl-unknown'],
    ]);
    const statusUrls = tracking.requestedUrls.filter((url) =>
      url.includes('/ci-configuration/status'),
    );
    expect(statusUrls.map((url) => new URL(url).searchParams.get('organizationKey'))).toEqual([
      'my-org',
    ]);
  });

  it('stays silent when the lookup fails', async () => {
    ciConfigurationMock.setStatusError(HttpStatus.ServiceUnavailable);
    await render();

    await waitFor(() => {
      expect(ciConfigurationMock.statusRequests).toHaveLength(1);
    });
    expect(await table.byText('gl-open').find()).toBeInTheDocument();
    expect(detailsButton('gl-open').query()).not.toBeInTheDocument();
    expect(byRole('alert').queryAll()).toHaveLength(0);
  });

  it('shows nothing, and asks nothing, while the server cannot say', async () => {
    ciConfigurationMock.setCapabilities({ status: false });
    await render();
    await flowUi.capabilitiesSettled.find();

    expect(await table.byText('gl-open').find()).toBeInTheDocument();
    expect(detailsButton('gl-open').query()).not.toBeInTheDocument();
    expect(ciConfigurationMock.statusRequests).toHaveLength(0);
  });

  it('shows nothing when the capabilities are not served at all', async () => {
    ciConfigurationMock.setCapabilities(null);
    await render();
    await flowUi.capabilitiesSettled.find();

    expect(await table.byText('gl-open').find()).toBeInTheDocument();
    expect(detailsButton('gl-open').query()).not.toBeInTheDocument();
    expect(ciConfigurationMock.statusRequests).toHaveLength(0);
  });

  it('works without the runs: the state is shown', async () => {
    ciConfigurationMock.setCapabilities({ runs: false });
    await render();

    expect(await detailsButton('gl-open').find()).toBeInTheDocument();
    expect(table.byRole('checkbox').queryAll()).toHaveLength(0);
    expect(flowUi.configureCiButton.query()).not.toBeInTheDocument();
  });
});

describe('the age of the request', () => {
  it.each([
    ['is absent', undefined],
    ['is null', null],
    ['cannot be read', 'yesterday-ish'],
  ])('is left out of the popover when the date %s', async (_, stateSince) => {
    ciConfigurationMock.setStatus('gl-merged', CiConfigurationMergeRequestState.Merged, {
      stateSince,
    });
    const { user } = renderAllProjects();

    await user.click(
      await ALL_PROJECTS_TABLE.byRole('row', { name: /gl-merged/ })
        .byRole('button', { name: DETAILS_NAME })
        .find(),
    );

    expect(await ui.popoverTitle(`${PREFIX}.status.merged.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.hint.merge_request`).get()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.since`).query()).not.toBeInTheDocument();
  });
});

describe.each([
  ['missing', undefined],
  ['not a web address', 'javascript:alert(1)'],
])('an open request whose address is %s', (_, mergeRequestUrl) => {
  it('is explained without a link', async () => {
    ciConfigurationMock.setStatus('gl-open', CiConfigurationMergeRequestState.Open, {
      mergeRequestUrl,
      stateSince: TWO_DAYS_AGO,
    });
    const { user } = renderAllProjects();

    await user.click(
      await ALL_PROJECTS_TABLE.byRole('row', { name: /gl-open/ })
        .byRole('button', { name: DETAILS_NAME })
        .find(),
    );

    expect(await ui.popoverTitle(`${PREFIX}.status.open.merge_request`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.open.hint`).get()).toBeVisible();
    expect(ui.anyRequestLink.query()).not.toBeInTheDocument();
  });
});

function seedGithubProjects() {
  onboardingMock.setProjects([
    mockCiProject('gh-open', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-merged', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-closed', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-unknown', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-none', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-done', {
      alm: OnboardingDevopsPlatform.Github,
      scanStatus: OnboardingProjectScanStatus.Scanned,
    }),
    mockCiProject('gl-open'),
    mockCiProject('bb-d', { alm: OnboardingDevopsPlatform.Bitbucket }),
  ]);
  for (const key of ['gh-open', 'gh-merged', 'gh-closed', 'gh-unknown', 'gh-none', 'gh-done']) {
    ciConfigurationMock.setProvider(key, GITHUB);
  }
  ciConfigurationMock.setStatus('gh-open', CiConfigurationMergeRequestState.Open, {
    mergeRequestUrl: PULL_REQUEST_URL,
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gh-merged', CiConfigurationMergeRequestState.Merged, {
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gh-closed', CiConfigurationMergeRequestState.Closed, {
    stateSince: TWO_DAYS_AGO,
  });
  ciConfigurationMock.setStatus('gh-unknown', CiConfigurationMergeRequestState.Unknown);
  ciConfigurationMock.setStatus('gl-open', CiConfigurationMergeRequestState.Open, {
    mergeRequestUrl: MERGE_REQUEST_URL,
    stateSince: TWO_DAYS_AGO,
  });
}

describe.each(TABLES)('GitHub projects in the $name', ({ render, table }) => {
  const row = (name: string) => table.byRole('row', { name: new RegExp(name) });
  const detailsButton = (name: string) => row(name).byRole('button', { name: DETAILS_NAME });

  beforeEach(() => {
    seedGithubProjects();
  });

  it('says it is a pull request, and leads to it while it is open', async () => {
    const user = await render();

    await user.click(await detailsButton('gh-open').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.open.pull_request`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.open.hint`).get()).toBeVisible();
    const link = ui.pullRequestLink.get();
    expect(link).toHaveAttribute('href', PULL_REQUEST_URL);
    expect(link).toHaveAttribute('target', '_blank');
    expect(ui.openLink.query()).not.toBeInTheDocument();
  });

  it('talks about the workflow of a merged pull request', async () => {
    const user = await render();

    await user.click(await detailsButton('gh-merged').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.merged.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.merged.hint.pull_request`).get()).toBeVisible();
    expect(ui.text(AGE).get()).toBeVisible();
  });

  it('explains a closed pull request the same way as a merge request', async () => {
    const user = await render();

    await user.click(await detailsButton('gh-closed').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.closed.title`).find()).toBeVisible();
    expect(ui.text(`${PREFIX}.status.closed.hint`).get()).toBeVisible();
    expect(ui.setUpCiAgainLink.get()).toBeVisible();
  });

  it('keeps the merge request wording for the GitLab projects of the same page', async () => {
    const user = await render();

    await user.click(await detailsButton('gl-open').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.open.merge_request`).find()).toBeVisible();
    expect(ui.openLink.get()).toHaveAttribute('href', MERGE_REQUEST_URL);
  });

  it('leaves the GitHub rows without a state, or already analyzed, as plain badges', async () => {
    await render();
    await detailsButton('gh-merged').find();

    for (const name of ['gh-unknown', 'gh-none', 'gh-done', 'bb-d']) {
      expect(detailsButton(name).query()).not.toBeInTheDocument();
    }
    for (const name of ['gh-unknown', 'gh-none', 'bb-d']) {
      expect(row(name).byText(NOT_ANALYZED).get()).toBeInTheDocument();
    }
  });

  it('asks about the GitHub and GitLab projects never scanned, not the others', async () => {
    await render();
    await detailsButton('gh-merged').find();

    expect(ciConfigurationMock.statusRequests).toEqual([
      ['gh-closed', 'gh-merged', 'gh-none', 'gh-open', 'gh-unknown', 'gl-open'],
    ]);
  });
});

describe('Configure CI', () => {
  it('still leaves a GitHub project with a pull request out of the selection', async () => {
    seedGithubProjects();
    const user = await renderModal();

    await flowUi.projectsTable
      .byRole('row', { name: /gh-open/ })
      .byRole('button', { name: DETAILS_NAME })
      .find();
    const checkbox = flowUi.selectProject('gh-open').get();
    expect(checkbox).toHaveAttribute('aria-disabled', 'true');
    expect(checkbox).toHaveAttribute('title', `${PREFIX}.selection.blocked.not_gitlab`);

    await user.click(checkbox);
    expect(flowUi.selectionSummary(1).query()).not.toBeInTheDocument();
    expect(flowUi.selectProject('gl-open').get()).not.toHaveAttribute('aria-disabled', 'true');
  });
});

describe('the popover inside the Configure projects modal', () => {
  const openButton = (name: string) =>
    flowUi.projectsTable
      .byRole('row', { name: new RegExp(name) })
      .byRole('button', { name: DETAILS_NAME });

  it('opens within the modal and closes alone on Escape, leaving the modal open', async () => {
    const user = await renderModal();

    await user.click(await openButton('gl-open').find());

    expect(await ui.popoverTitle(`${PREFIX}.status.open.merge_request`).find()).toBeVisible();
    expect(ui.openLink.get()).toBeVisible();
    expect(flowUi.projectsTable.get()).toBeInTheDocument();

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(
        ui.popoverTitle(`${PREFIX}.status.open.merge_request`).query(),
      ).not.toBeInTheDocument();
    });
    expect(flowUi.projectsTable.get()).toBeInTheDocument();
  });

  it('closes when clicking elsewhere in the modal, which stays open', async () => {
    const user = await renderModal();
    await user.click(await openButton('gl-merged').find());
    await ui.popoverTitle(`${PREFIX}.status.merged.title`).find();

    await user.click(flowUi.projectsTable.byRole('columnheader').getAll()[1]);

    await waitFor(() => {
      expect(ui.popoverTitle(`${PREFIX}.status.merged.title`).query()).not.toBeInTheDocument();
    });
    expect(flowUi.projectsTable.get()).toBeInTheDocument();
  });
});

const ACTION_PREFIX = 'onboarding_dashboard.projects.action';

/** The entries once the access of the reader is known: until then, a placeholder holds a slot. */
async function findSettledMenuItems() {
  await byRole('menuitem').findAll();
  await waitFor(() => {
    expect(
      byRole('menuitem', { name: `${ACTION_PREFIX}.checking_access` }).query(),
    ).not.toBeInTheDocument();
  });

  return byRole('menuitem').getAll();
}

describe.each(TABLES)('the row menu in the $name', ({ render, table }) => {
  const row = (name: string) => table.byRole('row', { name: new RegExp(name) });

  /** The entries of the menu, in order, by the key of their label: an external one adds a hint. */
  async function openMenu(user: Awaited<ReturnType<typeof render>>, name: string) {
    await user.click(
      await row(name)
        .byRole('button', {
          name: new RegExp('^onboarding_dashboard\\.projects\\.actions\\.label'),
        })
        .find(),
    );
    const items = await findSettledMenuItems();

    return items.map((item) => ({
      href: item.getAttribute('href'),
      key: new RegExp(`^${ACTION_PREFIX.replaceAll('.', '\\.')}\\.([a-z_.]+)`).exec(
        item.textContent ?? '',
      )?.[1],
      target: item.getAttribute('target'),
    }));
  }

  it('reviews an open merge request first, then sets CI up manually', async () => {
    const user = await render();
    await row('gl-open').byRole('button', { name: DETAILS_NAME }).find();

    const items = await openMenu(user, 'gl-open');

    expect(items.map(({ key }) => key)).toEqual([
      'review_request.merge_request',
      'set_up_ci_manually',
    ]);
    expect(items[0]).toMatchObject({ href: MERGE_REQUEST_URL, target: '_blank' });
  });

  it('checks the pipeline of a merged request, then adds the token, without configuring CI', async () => {
    ciConfigurationMock.setStatus('gl-merged', CiConfigurationMergeRequestState.Merged, {
      mergeRequestUrl: 'https://gitlab.example.com/acme/gl-merged/-/merge_requests/9',
      stateSince: TWO_DAYS_AGO,
    });
    const user = await render();
    await row('gl-merged').byRole('button', { name: DETAILS_NAME }).find();

    const items = await openMenu(user, 'gl-merged');

    expect(items.map(({ key }) => key)).toEqual(['check_pipeline', 'add_analysis_token']);
    expect(items[0]).toMatchObject({
      href: 'https://gitlab.example.com/acme/gl-merged/-/pipelines',
      target: '_blank',
    });
    expect(items[1].target).toBe('_blank');
  });

  it('leaves the pipeline out when the address of a merged request is not one it knows', async () => {
    ciConfigurationMock.setStatus('gl-merged', CiConfigurationMergeRequestState.Merged, {
      mergeRequestUrl: 'https://gitlab.example.com/acme/gl-merged',
      stateSince: TWO_DAYS_AGO,
    });
    const user = await render();
    await row('gl-merged').byRole('button', { name: DETAILS_NAME }).find();

    const items = await openMenu(user, 'gl-merged');

    expect(items.map(({ key }) => key)).toEqual(['add_analysis_token']);
  });

  it('sets CI up again for a closed request, and leads to the request', async () => {
    ciConfigurationMock.setStatus('gl-closed', CiConfigurationMergeRequestState.Closed, {
      mergeRequestUrl: 'https://gitlab.example.com/acme/gl-closed/-/merge_requests/4',
      stateSince: TWO_DAYS_AGO,
    });
    const user = await render();
    await row('gl-closed').byRole('button', { name: DETAILS_NAME }).find();

    const items = await openMenu(user, 'gl-closed');

    expect(items.map(({ key }) => key)).toEqual([
      'set_up_ci_again',
      'view_closed_request.merge_request',
    ]);
    expect(items[1]).toMatchObject({
      href: 'https://gitlab.example.com/acme/gl-closed/-/merge_requests/4',
      target: '_blank',
    });
  });

  it('leaves the menu of the rows without a request state as it was', async () => {
    const user = await render();
    await row('gl-merged').byRole('button', { name: DETAILS_NAME }).find();

    const items = await openMenu(user, 'gl-none');

    expect(items.map(({ key }) => key)).toEqual(['configure_ci']);
  });
});

describe('the row menu of the GitHub projects', () => {
  beforeEach(() => {
    seedGithubProjects();
  });

  it.each([
    ['gh-open', ['review_request.pull_request', 'set_up_ci_manually']],
    ['gh-merged', ['add_analysis_token']],
    ['gh-closed', ['set_up_ci_again']],
  ])('is worded for a pull request on %s', async (name, keys) => {
    ciConfigurationMock.setStatus('gh-merged', CiConfigurationMergeRequestState.Merged, {
      stateSince: TWO_DAYS_AGO,
    });
    const { user } = renderAllProjects();
    const projectRow = ALL_PROJECTS_TABLE.byRole('row', { name: new RegExp(name) });
    await projectRow.byRole('button', { name: DETAILS_NAME }).find();

    await user.click(projectRow.byRole('button', { name: /actions\.label/ }).get());

    const items = await findSettledMenuItems();
    expect(items).toHaveLength(keys.length);
    items.forEach((item, index) => {
      expect(item).toHaveTextContent(`${ACTION_PREFIX}.${keys[index]}`);
    });
  });

  it('leads to the pull request that is open', async () => {
    const { user } = renderAllProjects();
    const projectRow = ALL_PROJECTS_TABLE.byRole('row', { name: /gh-open/ });
    await projectRow.byRole('button', { name: DETAILS_NAME }).find();

    await user.click(projectRow.byRole('button', { name: /actions\.label/ }).get());

    const [first] = await byRole('menuitem').findAll();
    expect(first).toHaveAttribute('href', PULL_REQUEST_URL);
    expect(first).toHaveAttribute('target', '_blank');
  });

  it('checks the workflows of a merged pull request', async () => {
    ciConfigurationMock.setStatus('gh-merged', CiConfigurationMergeRequestState.Merged, {
      mergeRequestUrl: 'https://ghe.example.com/acme/gh-merged/pull/5',
      stateSince: TWO_DAYS_AGO,
    });
    const { user } = renderAllProjects();
    const mergedRow = ALL_PROJECTS_TABLE.byRole('row', { name: /gh-merged/ });
    await mergedRow.byRole('button', { name: DETAILS_NAME }).find();

    await user.click(mergedRow.byRole('button', { name: /actions\.label/ }).get());

    const [first] = await byRole('menuitem').findAll();
    expect(first).toHaveAttribute('href', 'https://ghe.example.com/acme/gh-merged/actions');
    expect(first).toHaveTextContent(`${ACTION_PREFIX}.check_pipeline`);
  });
});
