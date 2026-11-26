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

import { waitFor } from '@testing-library/react';
import { getProjectCiConfigurationUrl } from '~adapters/helpers/onboarding-actions';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingCiPlatformsQuery } from '~adapters/queries/onboarding';
import { CI_CONFIGURATION_MOCK_TOKEN_ERROR } from '~shared/api/mocks/CiConfigurationServiceMock';
import { trackRequestedUrls } from '~shared/api/mocks/server';
import { byRole, byText } from '~shared/helpers/testSelector';
import {
  CiConfigurationItemStatus,
  CiConfigurationProvider,
  CiConfigurationSkipReason,
  CiConfigurationTriggerOn,
} from '~shared/types/ci-configuration';
import {
  OnboardingDashboardAction,
  OnboardingDashboardSurface,
  OnboardingDashboardTelemetry,
} from '~shared/types/onboarding-dashboard-telemetry';
import {
  GITLAB_SETTING,
  GITLAB_TOKEN,
  mockSqServerCiPlatforms,
  openConfigureProjectsModal,
  renderCiConfigurationFlow,
  RUN_COMPLETION_TIMEOUT_MS,
  setupCiConfigurationMocks,
  SQ_CLOUD_GITLAB_CI_PLATFORMS,
  ui,
} from './ciConfigurationTestSetup';

const mockTelemetry = {
  trackActionBlocked: jest.fn(),
  trackActionSelected: jest.fn(),
  trackFilterChanged: jest.fn(),
  trackImportRequested: jest.fn(),
  trackStepSelected: jest.fn(),
  trackViewed: jest.fn(),
} satisfies Record<keyof OnboardingDashboardTelemetry, jest.Mock>;

jest.mock('~adapters/helpers/useOnboardingDashboardTelemetry', () => ({
  useOnboardingDashboardTelemetry: () => mockTelemetry,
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

const { ciConfigurationMock } = setupCiConfigurationMocks();

let tracking: ReturnType<typeof trackRequestedUrls>;

beforeEach(() => {
  Object.values(mockTelemetry).forEach((track) => {
    track.mockClear();
  });
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  jest
    .mocked(useOnboardingCiPlatformsQuery)
    .mockReturnValue(mockSqServerCiPlatforms(GITLAB_SETTING));
  tracking = trackRequestedUrls();
});

afterEach(() => {
  tracking.stopTracking();
});

type User = ReturnType<typeof renderCiConfigurationFlow>['user'];

async function openForm(user: User) {
  await openConfigureProjectsModal(user);
  await user.click(await ui.selectProject('gl-a').find());
  await user.click(ui.selectProject('gl-b').get());
  await user.click(ui.configureCiButton.get());
  await ui.formModal.find();
}

async function submitWithToken(user: User, token = GITLAB_TOKEN) {
  await user.click(ui.tokenInput.get());
  await user.paste(token);
  await user.click(ui.submitButton.get());
}

function countProjectRequests() {
  return tracking.requestedUrls.filter((url) => url.includes('/onboarding/projects')).length;
}

describe('form', () => {
  it('asks for what a run needs and keeps the token away from view', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);

    expect(
      ui.formModal.byText('onboarding_dashboard.ci_configuration.selection.summary.2').get(),
    ).toBeInTheDocument();
    // The only GitLab configuration is picked by itself.
    expect(ui.settingSelect.get()).toHaveValue(GITLAB_SETTING.key);
    expect(ui.tokenInput.get()).toHaveAttribute('type', 'password');
    expect(ui.tokenInput.get()).toHaveAttribute('autocomplete', 'off');
    expect(ui.submitButton.get()).toBeDisabled();

    await user.click(ui.tokenInput.get());
    await user.paste(GITLAB_TOKEN);

    expect(ui.submitButton.get()).toBeEnabled();
  });

  it('can be dismissed without starting anything', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);
    await user.click(ui.formCancelButton.get());

    expect(ui.formModal.query()).not.toBeInTheDocument();
    expect(ciConfigurationMock.startRequests).toHaveLength(0);
    expect(ui.selectionSummary(2).get()).toBeInTheDocument();
  });

  it('shows the refusal of a pre-flight check inline and stays open', async () => {
    ciConfigurationMock.setPreflightError('No GitLab configuration found for this server.');
    const { user } = renderCiConfigurationFlow();

    await openForm(user);
    await submitWithToken(user);

    expect(
      await ui.formModal.byText('No GitLab configuration found for this server.').find(),
    ).toBeInTheDocument();
    expect(ui.runModal.query()).not.toBeInTheDocument();
    expect(ui.location.get()).toBeEmptyDOMElement();
    expect(document.body).not.toHaveTextContent(GITLAB_TOKEN);
  });

  it('reports a token the server refuses', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);
    await submitWithToken(user, 'test-only-invalid-value');

    expect(await ui.formModal.byText(CI_CONFIGURATION_MOCK_TOKEN_ERROR).find()).toBeInTheDocument();
    expect(ui.runModal.query()).not.toBeInTheDocument();
  });
});

describe('on a product with a single configuration per platform', () => {
  beforeEach(() => {
    jest.mocked(useOnboardingCiPlatformsQuery).mockReturnValue(SQ_CLOUD_GITLAB_CI_PLATFORMS);
  });

  it('asks for no configuration, and starts the run without one', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    expect(ui.settingSelect.query()).not.toBeInTheDocument();
    expect(ui.submitButton.get()).toBeDisabled();

    await submitWithToken(user);

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(ciConfigurationMock.startRequests).toHaveLength(1);
    expect(ciConfigurationMock.startRequests[0]).not.toHaveProperty('dopSettingKey');
    expect(ciConfigurationMock.startRequests[0]).toEqual(
      expect.objectContaining({
        provider: CiConfigurationProvider.Gitlab,
        selection: { projectKeys: ['gl-a', 'gl-b'] },
      }),
    );
  });
});

describe('starting and following a run', () => {
  it('sends the selection and the defaults, then follows the run to its end', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);
    const projectRequestsBefore = countProjectRequests();

    await submitWithToken(user);

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(ciConfigurationMock.startRequests).toHaveLength(1);
    expect(ciConfigurationMock.startRequests[0]).toEqual({
      credential: { token: GITLAB_TOKEN, type: 'PERSONAL_ACCESS_TOKEN' },
      dopSettingKey: GITLAB_SETTING.key,
      dryRun: false,
      options: { allowFailure: false, triggerOn: CiConfigurationTriggerOn.Both },
      provider: CiConfigurationProvider.Gitlab,
      selection: { projectKeys: ['gl-a', 'gl-b'] },
    });

    // The run id, and nothing else, is kept in the address.
    expect(ui.location.get()).toHaveTextContent('?ciRun=run-1');

    // First read of the run: half of the repositories are processed.
    expect(await ui.runStatus('running').find()).toBeInTheDocument();
    expect(ui.runProgress(1, 2).get()).toBeInTheDocument();
    expect(ui.cancelRunButton.get()).toBeInTheDocument();

    // The poll brings it to its end, and the dashboard data is refreshed.
    expect(
      await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS }),
    ).toBeInTheDocument();
    expect(ui.runProgress(2, 2).get()).toBeInTheDocument();
    expect(ui.runCount('opened', 2).get()).toBeInTheDocument();
    expect(ui.cancelRunButton.query()).not.toBeInTheDocument();
    await waitFor(() => {
      expect(ui.mergeRequestLink.getAll()).toHaveLength(2);
    });
    expect(ui.resultRow('acme/gl-a').getAll()).toHaveLength(1);

    await waitFor(() => {
      expect(countProjectRequests()).toBeGreaterThan(projectRequestsBefore);
    });
  });

  it('scopes every call to the organization, under the onboarding path', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await submitWithToken(user);
    await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS });

    const runCalls = tracking.requestedUrls.filter((url) => url.includes('/ci-configuration/runs'));

    expect(runCalls.length).toBeGreaterThan(2);
    for (const url of runCalls) {
      expect(url).toContain('/onboarding/ci-configuration/runs');
      expect(new URL(url).searchParams.get('organizationKey')).toBe('my-org');
    }
  });

  it('sends the options the form was given', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await user.click(ui.dryRunCheckbox.get());
    await user.click(ui.allowFailureCheckbox.get());
    await user.click(ui.stageInput.get());
    await user.paste('quality');
    await user.click(ui.triggerSelect.get());
    await user.click(
      await byRole('option', {
        name: 'onboarding_dashboard.ci_configuration.form.trigger.mr',
      }).find(),
    );
    await submitWithToken(user);

    await ui.runModal.find();
    expect(ciConfigurationMock.startRequests[0]).toEqual(
      expect.objectContaining({
        dryRun: true,
        options: {
          allowFailure: true,
          stage: 'quality',
          triggerOn: CiConfigurationTriggerOn.MergeRequest,
        },
      }),
    );
    // A dry run reports what would be opened.
    expect(await ui.runCount('would_open', 1).find()).toBeInTheDocument();
  });

  it('never lets the token leave the request that carries it', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await submitWithToken(user);
    await ui.runStatus('running').find();
    await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS });

    expect(document.body).not.toHaveTextContent(GITLAB_TOKEN);
    expect(window.location.href).not.toContain(GITLAB_TOKEN);
    expect(ui.location.get()).not.toHaveTextContent(GITLAB_TOKEN);
    expect(tracking.requestedUrls.some((url) => url.includes(GITLAB_TOKEN))).toBe(false);

    const events = Object.values(mockTelemetry).flatMap((track): unknown[] => track.mock.calls);
    expect(JSON.stringify(events)).not.toContain(GITLAB_TOKEN);
    expect(mockTelemetry.trackActionSelected).toHaveBeenCalledWith(
      expect.objectContaining({
        action: OnboardingDashboardAction.StartCiConfigurationRun,
        surface: OnboardingDashboardSurface.ConfigureCiModal,
      }),
    );
  });

  it('cancels a run that is going on', async () => {
    ciConfigurationMock.setPollsToComplete(100);
    const { user } = renderCiConfigurationFlow();
    await openForm(user);
    await submitWithToken(user);

    await user.click(await ui.cancelRunButton.find());

    expect(await ui.runStatus('cancelled').find()).toBeInTheDocument();
    expect(ui.cancelRunButton.query()).not.toBeInTheDocument();
    expect(
      await ui.runModal.byText('onboarding_dashboard.ci_configuration.item.cancelled').find(),
    ).toBeInTheDocument();
    expect(mockTelemetry.trackActionSelected).toHaveBeenCalledWith(
      expect.objectContaining({ action: OnboardingDashboardAction.CancelCiConfigurationRun }),
    );
  });

  it('forgets the run once closed, and offers it again while it goes on', async () => {
    ciConfigurationMock.setPollsToComplete(100);
    const { user } = renderCiConfigurationFlow();
    await openForm(user);
    await submitWithToken(user);
    await ui.runModal.find();

    await user.click(ui.closeRunButton.get());

    expect(ui.runModal.query()).not.toBeInTheDocument();
    expect(ui.location.get()).toBeEmptyDOMElement();
    // The projects modal is still there, with a way back to the run.
    expect(await ui.activeRunNotice.find()).toBeInTheDocument();

    await user.click(ui.viewActiveRunButton.get());

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(ui.location.get()).toHaveTextContent('?ciRun=run-1');
  });
});

describe('the notice of a run that goes on', () => {
  it('goes away by itself once the run is over, without closing the projects modal', async () => {
    ciConfigurationMock.seedRun({ id: 'run-seeded', projectKeys: ['gl-a', 'gl-b'] });
    const { user } = renderCiConfigurationFlow();
    await openConfigureProjectsModal(user);
    await user.click(await ui.viewActiveRunButton.find());

    expect(
      await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(ui.activeRunNotice.query()).not.toBeInTheDocument();
    });
    expect(ui.viewActiveRunButton.query()).not.toBeInTheDocument();
  });

  it('goes away by itself when the run ends after its window was closed', async () => {
    ciConfigurationMock.setPollsToComplete(100);
    const { user } = renderCiConfigurationFlow();
    await openForm(user);
    await submitWithToken(user);
    await ui.runModal.find();
    await user.click(ui.closeRunButton.get());
    expect(await ui.activeRunNotice.find()).toBeInTheDocument();

    ciConfigurationMock.finishRun('run-1');

    await waitFor(
      () => {
        expect(ui.activeRunNotice.query()).not.toBeInTheDocument();
      },
      { timeout: RUN_COMPLETION_TIMEOUT_MS },
    );
    expect(ui.viewActiveRunButton.query()).not.toBeInTheDocument();
  });
});

describe('resuming', () => {
  it('brings a run back from the address after a reload', async () => {
    ciConfigurationMock.seedRun({ id: 'run-seeded', projectKeys: ['gl-a', 'gl-b'] });

    renderCiConfigurationFlow(['/?ciRun=run-seeded']);

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(await ui.runStatus('running').find()).toBeInTheDocument();
    expect(
      await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS }),
    ).toBeInTheDocument();
    expect(ui.resultRow('acme/gl-b').getAll()).toHaveLength(1);
  });

  it('says so when the run does not exist any more', async () => {
    renderCiConfigurationFlow(['/?ciRun=gone']);

    expect(await ui.runNotFound.find()).toBeInTheDocument();
    expect(ui.cancelRunButton.query()).not.toBeInTheDocument();
  });
});

describe('results', () => {
  beforeEach(() => {
    ciConfigurationMock.setOutcomes({
      'gl-b': {
        error: null,
        skipReason: CiConfigurationSkipReason.OtherCiDetected,
        status: CiConfigurationItemStatus.Skipped,
      },
      'gl-c': {
        error: 'GitLab answered with an error',
        skipReason: null,
        status: CiConfigurationItemStatus.Failed,
      },
    });
    ciConfigurationMock.seedRun({
      id: 'run-done',
      polls: 5,
      projectKeys: ['gl-a', 'gl-b', 'gl-c'],
    });
  });

  it('tells what became of each repository', async () => {
    renderCiConfigurationFlow(['/?ciRun=run-done']);

    expect(await ui.runStatus('completed').find()).toBeInTheDocument();
    expect(ui.runCount('opened', 1).get()).toBeInTheDocument();
    expect(ui.runCount('skipped', 1).get()).toBeInTheDocument();
    expect(ui.runCount('failed', 1).get()).toBeInTheDocument();

    const opened = await ui.resultRow('acme/gl-a').find();
    expect(ui.mergeRequestLink.get(opened)).toHaveAttribute(
      'href',
      'https://gitlab.example.com/acme/gl-a/-/merge_requests/1',
    );
    expect(ui.setUpManuallyLink.query(opened)).not.toBeInTheDocument();

    const skipped = ui.resultRow('acme/gl-b').get();
    expect(
      byText('onboarding_dashboard.ci_configuration.skip.other_ci_detected').get(skipped),
    ).toBeInTheDocument();
    const { pathname, search } = getProjectCiConfigurationUrl('gl-b');
    expect(ui.setUpManuallyLink.get(skipped)).toHaveAttribute(
      'href',
      expect.stringContaining(`${pathname}${search}`),
    );

    const failed = ui.resultRow('acme/gl-c').get();
    expect(byText('GitLab answered with an error').get(failed)).toBeInTheDocument();
  });

  it('narrows the results by status', async () => {
    const { user } = renderCiConfigurationFlow(['/?ciRun=run-done']);

    await ui.resultRow('acme/gl-a').find();
    await user.click(ui.resultsFilter.get());
    await user.click(await ui.filterOption('skipped').find());

    await waitFor(() => {
      expect(ui.resultRow('acme/gl-a').query()).not.toBeInTheDocument();
    });
    expect(ui.resultRow('acme/gl-b').get()).toBeInTheDocument();
    expect(ui.resultRow('acme/gl-c').query()).not.toBeInTheDocument();
    expect(mockTelemetry.trackFilterChanged).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'skipped' }),
    );
  });
});
