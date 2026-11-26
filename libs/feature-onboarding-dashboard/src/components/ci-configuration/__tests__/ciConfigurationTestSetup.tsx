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

import { Button } from '@sonarsource/echoes-react';
import { Options as UserEventOptions, UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { useLocation } from 'react-router';
import {
  useOnboardingCiPlatformsQuery,
  useOnboardingOrganizationKey,
} from '~adapters/queries/onboarding';
import {
  CI_CONFIGURATION_MOCK_DOP_SETTING_KEY,
  CiConfigurationServiceMock,
} from '~shared/api/mocks/CiConfigurationServiceMock';
import { OnboardingServiceMock } from '~shared/api/mocks/OnboardingServiceMock';
import { registerServiceMocks, server } from '~shared/api/mocks/server';
import { mockLoggedInUser } from '~shared/helpers/mocks/users';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byLabelText, byRole, byTestId, byText } from '~shared/helpers/testSelector';
import { useCiConfigurationCapabilitiesQuery } from '~shared/queries/ci-configuration';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  OnboardingCiPlatforms,
  OnboardingDevopsPlatform,
  OnboardingDopSetting,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { ConfigureProjectsModal } from '../../journey/modals/ConfigureProjectsModal';
import { CiConfigurationRunResume } from '../CiConfigurationRunResume';

/**
 * Lifecycle, fixtures, render helper and selectors shared by the CI configuration integration
 * suites. Each suite declares its own `jest.mock` calls, which only apply to the file that makes
 * them: the product adapters (`onboarding-actions`, `useCanCreateProjects` and the DevOps platform
 * settings query) are pinned there so the suites behave the same on SQ-Server and SQ-Cloud.
 */

export const GITLAB_SETTING: OnboardingDopSetting = {
  id: 'gl-1',
  key: CI_CONFIGURATION_MOCK_DOP_SETTING_KEY,
  type: OnboardingDevopsPlatform.Gitlab,
};

export const GITHUB_SETTING: OnboardingDopSetting = {
  id: 'gh-1',
  key: 'my-github',
  type: OnboardingDevopsPlatform.Github,
};

/** What SQ-Server answers: its configurations, listed under the platform of each. */
export function mockSqServerCiPlatforms(...settings: OnboardingDopSetting[]) {
  const data: OnboardingCiPlatforms = {};

  for (const setting of settings) {
    data[setting.type] = [...(data[setting.type] ?? []), setting];
  }

  return mockCiPlatformsQuery(data);
}

/** The answer of the platforms hook, of which only the data is read. */
function mockCiPlatformsQuery(data: OnboardingCiPlatforms) {
  return { data } as unknown as ReturnType<typeof useOnboardingCiPlatformsQuery>;
}

/** What SQ-Cloud answers: the platform of the organization, which has no configuration to pick. */
export const SQ_CLOUD_GITHUB_CI_PLATFORMS = mockCiPlatformsQuery({
  [OnboardingDevopsPlatform.Github]: [],
});

export const SQ_CLOUD_GITLAB_CI_PLATFORMS = mockCiPlatformsQuery({
  [OnboardingDevopsPlatform.Gitlab]: [],
});

export const GITLAB_TOKEN = 'test-only-gitlab-secret-value';

/** Built, not written out, so that nothing here looks like a token of the platform. */
export const GITHUB_TOKEN = ['tok', 'test-only-github-value'].join('-');

const OPEN_TRIGGER = 'open_modal';

export function mockCiProject(
  key: string,
  overrides: Partial<OnboardingProject> = {},
): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Gitlab,
    analysisMode: OnboardingProjectAnalysisMode.None,
    key,
    name: key,
    path: `acme/${key}`,
    scanStatus: OnboardingProjectScanStatus.NotScanned,
    ...overrides,
  };
}

/**
 * Two GitLab and two GitHub projects that can be configured, and one of each reason why a project
 * cannot: a platform the server does not run on, and an analysis that is already there.
 */
export function mockCiProjects(): OnboardingProject[] {
  return [
    mockCiProject('gl-a'),
    mockCiProject('gl-b'),
    mockCiProject('gh-c', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('gh-d', { alm: OnboardingDevopsPlatform.Github }),
    mockCiProject('bb-e', { alm: OnboardingDevopsPlatform.Bitbucket }),
    mockCiProject('gl-done', {
      analysisMode: OnboardingProjectAnalysisMode.Ci,
      lastScan: 1740528000000,
      scanStatus: OnboardingProjectScanStatus.Scanned,
    }),
  ];
}

export function setupCiConfigurationMocks() {
  const onboardingMock = new OnboardingServiceMock();
  const ciConfigurationMock = new CiConfigurationServiceMock();

  beforeAll(() => {
    registerServiceMocks(onboardingMock, ciConfigurationMock);
    HTMLElement.prototype.scrollTo = jest.fn();
  });

  beforeEach(() => {
    onboardingMock.setProjects(mockCiProjects());
    for (const key of ['gh-c', 'gh-d']) {
      ciConfigurationMock.setProvider(key, CiConfigurationProvider.Github);
    }
    server.use(
      http.get('*/api/navigation/component', () =>
        HttpResponse.json({ configuration: { canBrowseProject: true, showPermissions: true } }),
      ),
    );
  });

  afterEach(() => {
    onboardingMock.reset();
    ciConfigurationMock.reset();
  });

  return { ciConfigurationMock, onboardingMock };
}

/**
 * Renders once the capabilities are answered or refused, the point from which what they gate has
 * been decided. Waiting on the request alone would stop at its start, before the answer is read.
 */
export function CiCapabilitiesSettledMarker() {
  const organizationKey = useOnboardingOrganizationKey();
  const { isPending } = useCiConfigurationCapabilitiesQuery({ organizationKey });

  return isPending ? null : <span data-testid="ci-capabilities-settled" />;
}

function LocationSearch() {
  return <span data-testid="location-search">{useLocation().search}</span>;
}

/** The "Configure projects" modal and the run view the dashboard mounts next to it. */
export function renderCiConfigurationFlow(
  initialEntries = ['/'],
  userEventOptions?: UserEventOptions,
) {
  return renderWithRouter(
    <>
      <ConfigureProjectsModal>
        <Button>{OPEN_TRIGGER}</Button>
      </ConfigureProjectsModal>
      <CiConfigurationRunResume />
      <CiCapabilitiesSettledMarker />
      <LocationSearch />
    </>,
    { initialCurrentUser: mockLoggedInUser({ login: 'luke' }), initialEntries, userEventOptions },
  );
}

export async function openConfigureProjectsModal(user: UserEvent) {
  await user.click(ui.openTrigger.get());
  await ui.projectsTable.find();
}

const PREFIX = 'onboarding_dashboard.ci_configuration';

export const ui = {
  openTrigger: byRole('button', { name: OPEN_TRIGGER }),
  projectsTable: byRole('table', { name: 'onboarding_dashboard.journey.analyze.modal.title' }),
  location: byTestId('location-search'),
  capabilitiesSettled: byTestId('ci-capabilities-settled'),

  // Selection in the projects table.
  selectProject: (name: string) =>
    byRole('checkbox', { name: `${PREFIX}.selection.select_project.${name}` }),
  selectPage: byRole('checkbox', { name: `${PREFIX}.selection.select_page` }),
  selectionHint: byText(`${PREFIX}.selection.hint`),
  selectionSummary: (count: number) => byText(`${PREFIX}.selection.summary.${count}`),
  configureCiButton: byRole('button', { name: `${PREFIX}.action.configure` }),
  activeRunNotice: byText(`${PREFIX}.notice.active_run`),
  viewActiveRunButton: byRole('button', { name: `${PREFIX}.notice.view` }),

  // Form modal.
  formModal: byRole('dialog', { name: `${PREFIX}.form.title` }),
  settingSelect: byRole('combobox', { name: new RegExp(`${PREFIX}\\.form\\.setting\\.label`) }),
  triggerSelect: byRole('combobox', { name: new RegExp(`${PREFIX}\\.form\\.trigger\\.label`) }),
  secretNameInput: byRole('textbox', {
    name: new RegExp(`${PREFIX}\\.form\\.secret_name\\.label`),
  }),
  stageInput: byRole('textbox', { name: new RegExp(`${PREFIX}\\.form\\.stage\\.label`) }),
  allowFailureCheckbox: byRole('checkbox', { name: `${PREFIX}.form.allow_failure.label` }),
  dryRunCheckbox: byRole('checkbox', { name: `${PREFIX}.form.dry_run.label` }),
  tokenInput: byLabelText(new RegExp(`${PREFIX}\\.form\\.token\\.label`)),
  submitButton: byRole('button', { name: `${PREFIX}.form.submit` }),
  formCancelButton: byRole('button', { name: 'cancel' }),

  // Run modal.
  runModal: byRole('dialog', { name: `${PREFIX}.run.title` }),
  runStatus: (status: string) => byText(`${PREFIX}.run.status.${status}`),
  runProgress: (processed: number, total: number) =>
    byText(`${PREFIX}.run.progress.${processed}.${total}`),
  runProgressBar: byRole('progressbar', { name: `${PREFIX}.run.progress.label` }),
  runCount: (kind: string, count: number) => byText(`${PREFIX}.run.count.${kind}.${count}`),
  runNotFound: byText(`${PREFIX}.run.not_found`),
  cancelRunButton: byRole('button', { name: `${PREFIX}.run.cancel` }),
  closeRunButton: byRole('button', { name: 'close' }),
  resultsTable: byRole('table', { name: `${PREFIX}.run.table.title` }),
  resultsFilter: byRole('combobox', { name: `${PREFIX}.run.filter.label` }),
  filterOption: (name: string) => byRole('option', { name: `${PREFIX}.run.filter.${name}` }),
  resultRow: (repository: string) =>
    byRole('dialog', { name: `${PREFIX}.run.title` }).byRole('row', {
      name: new RegExp(repository),
    }),
  mergeRequestLink: byRole('link', {
    name: new RegExp(`^${PREFIX}\\.item\\.merge_request(?!\\.github)`),
  }),
  pullRequestLink: byRole('link', {
    name: new RegExp(`^${PREFIX}\\.item\\.merge_request\\.github`),
  }),
  setUpManuallyLink: byRole('link', { name: new RegExp(`^${PREFIX}\\.item\\.set_up_manually`) }),
};

/** Time given to a run to be polled to its end: one poll every two seconds. */
export const RUN_COMPLETION_TIMEOUT_MS = 6000;
