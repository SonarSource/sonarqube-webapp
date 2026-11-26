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
import { PointerEventsCheckLevel } from '@testing-library/user-event';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingCiPlatformsQuery } from '~adapters/queries/onboarding';
import { trackRequestedUrls } from '~shared/api/mocks/server';
import { byRole, byText } from '~shared/helpers/testSelector';
import {
  CiConfigurationItemStatus,
  CiConfigurationProvider,
  CiConfigurationSkipReason,
  CiConfigurationTriggerOn,
} from '~shared/types/ci-configuration';
import {
  GITHUB_SETTING,
  GITHUB_TOKEN,
  GITLAB_SETTING,
  mockSqServerCiPlatforms,
  openConfigureProjectsModal,
  renderCiConfigurationFlow,
  RUN_COMPLETION_TIMEOUT_MS,
  setupCiConfigurationMocks,
  SQ_CLOUD_GITHUB_CI_PLATFORMS,
  ui,
} from './ciConfigurationTestSetup';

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

const PREFIX = 'onboarding_dashboard.ci_configuration';

let tracking: ReturnType<typeof trackRequestedUrls>;

beforeEach(() => {
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  jest
    .mocked(useOnboardingCiPlatformsQuery)
    .mockReturnValue(mockSqServerCiPlatforms(GITLAB_SETTING, GITHUB_SETTING));
  tracking = trackRequestedUrls();
});

afterEach(() => {
  tracking.stopTracking();
});

type User = ReturnType<typeof renderCiConfigurationFlow>['user'];

async function openForm(user: User, first = 'gh-c', second = 'gh-d') {
  await openConfigureProjectsModal(user);
  await user.click(await ui.selectProject(first).find());
  await user.click(ui.selectProject(second).get());
  await user.click(ui.configureCiButton.get());
  await ui.formModal.find();
}

async function submitWithToken(user: User, token = GITHUB_TOKEN) {
  await user.click(ui.tokenInput.get());
  await user.paste(token);
  await user.click(ui.submitButton.get());
}

describe('form', () => {
  it('asks for what a run on GitHub needs and keeps the token away from view', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);

    expect(ui.formModal.byText(`${PREFIX}.selection.summary.2`).get()).toBeInTheDocument();
    expect(ui.formModal.byText(`${PREFIX}.form.description.github`).get()).toBeInTheDocument();
    // Only the GitHub configurations are offered, and the only one is picked by itself.
    expect(
      ui.formModal
        .byRole('combobox', { name: new RegExp(`${PREFIX}\\.form\\.setting\\.label\\.github`) })
        .get(),
    ).toHaveValue(GITHUB_SETTING.key);
    expect(
      ui.formModal.byLabelText(new RegExp(`${PREFIX}\\.form\\.token\\.label\\.github`)).get(),
    ).toBe(ui.tokenInput.get());
    expect(ui.tokenInput.get()).toHaveAttribute('type', 'password');
    expect(ui.tokenInput.get()).toHaveAttribute('autocomplete', 'off');
    expect(ui.formModal.byText(`${PREFIX}.form.token.help.github`).get()).toBeInTheDocument();
    expect(ui.submitButton.get()).toBeDisabled();

    await user.click(ui.tokenInput.get());
    await user.paste(GITHUB_TOKEN);

    expect(ui.submitButton.get()).toBeEnabled();
  });

  it('leaves out the options of a GitLab job, and asks for the name of the Actions secret', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);

    expect(ui.stageInput.query()).not.toBeInTheDocument();
    expect(ui.allowFailureCheckbox.query()).not.toBeInTheDocument();
    expect(ui.secretNameInput.get()).toBeInTheDocument();
    expect(ui.formModal.byText(`${PREFIX}.form.secret_name.help`).get()).toBeInTheDocument();
    expect(ui.dryRunCheckbox.get()).toBeInTheDocument();
    expect(ui.formModal.byText(`${PREFIX}.form.dry_run.help.github`).get()).toBeInTheDocument();
  });

  it('keeps the GitLab form for GitLab projects', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user, 'gl-a', 'gl-b');

    expect(ui.stageInput.get()).toBeInTheDocument();
    expect(ui.allowFailureCheckbox.get()).toBeInTheDocument();
    expect(ui.secretNameInput.query()).not.toBeInTheDocument();
    expect(
      ui.formModal.byText(`${PREFIX}.form.description.github`).query(),
    ).not.toBeInTheDocument();
    expect(ui.settingSelect.get()).toHaveValue(GITLAB_SETTING.key);
  });

  it('offers pull requests where GitLab offers merge requests', async () => {
    const { user } = renderCiConfigurationFlow();

    await openForm(user);
    await user.click(ui.triggerSelect.get());

    expect(
      await byRole('option', { name: `${PREFIX}.form.trigger.both.github` }).find(),
    ).toBeInTheDocument();
    expect(byRole('option', { name: `${PREFIX}.form.trigger.pr` }).get()).toBeInTheDocument();
    expect(byRole('option', { name: `${PREFIX}.form.trigger.main` }).get()).toBeInTheDocument();
    expect(byRole('option', { name: `${PREFIX}.form.trigger.mr` }).query()).not.toBeInTheDocument();
    expect(
      byRole('option', { name: `${PREFIX}.form.trigger.both` }).query(),
    ).not.toBeInTheDocument();
  });

  it.each(['GITHUB_TOKEN', 'github_token', '1TOKEN', 'MY-TOKEN', 'MY TOKEN'])(
    'refuses %s as the name of the Actions secret',
    async (name) => {
      const { user } = renderCiConfigurationFlow();
      await openForm(user);

      await user.click(ui.secretNameInput.get());
      await user.paste(name);
      await user.click(ui.tokenInput.get());
      await user.paste(GITHUB_TOKEN);

      expect(ui.secretNameInput.get()).toBeInvalid();
      expect(ui.formModal.byText(`${PREFIX}.form.secret_name.invalid`).get()).toBeInTheDocument();
      expect(ui.submitButton.get()).toBeDisabled();
    },
  );

  it('shows the refusal of the server inline when a project is on the other platform', async () => {
    ciConfigurationMock.setProvider('gh-d', CiConfigurationProvider.Gitlab);
    const { user } = renderCiConfigurationFlow();

    await openForm(user);
    await submitWithToken(user);

    expect(
      await ui.formModal.byText(/The selection mixes DevOps platforms: gh-d/).find(),
    ).toBeInTheDocument();
    expect(ui.runModal.query()).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(GITHUB_TOKEN);
  });
});

describe('starting and following a run', () => {
  it('sends the GitHub options only, then follows the run to its end', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await submitWithToken(user);

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(ciConfigurationMock.startRequests).toHaveLength(1);
    expect(ciConfigurationMock.startRequests[0]).toEqual({
      credential: { token: GITHUB_TOKEN, type: 'PERSONAL_ACCESS_TOKEN' },
      dopSettingKey: GITHUB_SETTING.key,
      dryRun: false,
      options: { triggerOn: CiConfigurationTriggerOn.Both },
      provider: CiConfigurationProvider.Github,
      selection: { projectKeys: ['gh-c', 'gh-d'] },
    });
    expect(ui.location.get()).toHaveTextContent('?ciRun=run-1');
    expect(ui.runModal.byText(`${PREFIX}.run.description.github`).get()).toBeInTheDocument();

    expect(
      await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS }),
    ).toBeInTheDocument();
    expect(ui.runCount('opened', 2).get()).toBeInTheDocument();
    await waitFor(() => {
      expect(ui.pullRequestLink.getAll()).toHaveLength(2);
    });
    expect(ui.pullRequestLink.getAll()[0]).toHaveAttribute(
      'href',
      'https://github.example.com/acme/gh-c/pull/1',
    );
    expect(ui.mergeRequestLink.query()).not.toBeInTheDocument();
  });

  it('sends the pull request trigger and the name of the secret', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await user.click(ui.dryRunCheckbox.get());
    await user.click(ui.secretNameInput.get());
    await user.paste('SONAR_ANALYSIS');
    await user.click(ui.triggerSelect.get());
    await user.click(await byRole('option', { name: `${PREFIX}.form.trigger.pr` }).find());
    await submitWithToken(user);

    await ui.runModal.find();
    expect(ciConfigurationMock.startRequests[0]).toEqual(
      expect.objectContaining({
        dryRun: true,
        options: {
          sonarTokenVarName: 'SONAR_ANALYSIS',
          triggerOn: CiConfigurationTriggerOn.PullRequest,
        },
        provider: CiConfigurationProvider.Github,
      }),
    );
    expect(ui.runModal.byText(`${PREFIX}.run.dry_run.github`).get()).toBeInTheDocument();
    expect(await ui.runCount('would_open', 1).find()).toBeInTheDocument();
    expect(
      await byText(`${PREFIX}.item.would_open.github`).find(undefined, {
        timeout: RUN_COMPLETION_TIMEOUT_MS,
      }),
    ).toBeInTheDocument();
  });

  it('never lets the token leave the request that carries it', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);

    await submitWithToken(user);
    await ui.runStatus('completed').find(undefined, { timeout: RUN_COMPLETION_TIMEOUT_MS });

    expect(document.body).not.toHaveTextContent(GITHUB_TOKEN);
    expect(window.location.href).not.toContain(GITHUB_TOKEN);
    expect(ui.location.get()).not.toHaveTextContent(GITHUB_TOKEN);
    expect(tracking.requestedUrls.some((url) => url.includes(GITHUB_TOKEN))).toBe(false);
    expect(JSON.stringify(window.localStorage)).not.toContain(GITHUB_TOKEN);
    expect(JSON.stringify(window.sessionStorage)).not.toContain(GITHUB_TOKEN);
  });

  it('does not keep the token when the form is reopened', async () => {
    const { user } = renderCiConfigurationFlow();
    await openForm(user);
    await user.click(ui.tokenInput.get());
    await user.paste(GITHUB_TOKEN);

    await user.click(ui.formCancelButton.get());
    await user.click(ui.configureCiButton.get());

    expect(await ui.tokenInput.find()).toHaveValue('');
  });
});

describe('on a product with a single configuration per platform', () => {
  beforeEach(() => {
    jest.mocked(useOnboardingCiPlatformsQuery).mockReturnValue(SQ_CLOUD_GITHUB_CI_PLATFORMS);
  });

  it('offers the selection to the projects of the platform, and to them only', async () => {
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);

    expect(await ui.selectProject('gh-c').find()).not.toHaveAttribute('aria-disabled', 'true');
    expect(ui.selectProject('gl-a').get()).toHaveAttribute('aria-disabled', 'true');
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
        provider: CiConfigurationProvider.Github,
        selection: { projectKeys: ['gh-c', 'gh-d'] },
      }),
    );
  });
});

describe('results', () => {
  it('tells what became of each repository, in the words of GitHub', async () => {
    ciConfigurationMock.setOutcomes({
      'gh-d': {
        error: null,
        skipReason: CiConfigurationSkipReason.MrAlreadyOpen,
        status: CiConfigurationItemStatus.Skipped,
      },
      'gh-e': {
        error: null,
        skipReason: CiConfigurationSkipReason.WorkflowCollision,
        status: CiConfigurationItemStatus.Skipped,
      },
      'gh-f': {
        error: 'GitHub answered with an error',
        skipReason: null,
        status: CiConfigurationItemStatus.Failed,
      },
    });
    ciConfigurationMock.seedRun({
      id: 'run-done',
      polls: 5,
      projectKeys: ['gh-c', 'gh-d', 'gh-e', 'gh-f'],
      provider: CiConfigurationProvider.Github,
    });

    renderCiConfigurationFlow(['/?ciRun=run-done']);

    expect(await ui.runStatus('completed').find()).toBeInTheDocument();
    expect(ui.runModal.byText(`${PREFIX}.run.description.github`).get()).toBeInTheDocument();

    const opened = await ui.resultRow('acme/gh-c').find();
    expect(ui.pullRequestLink.get(opened)).toHaveAttribute(
      'href',
      'https://github.example.com/acme/gh-c/pull/1',
    );

    const alreadyOpen = ui.resultRow('acme/gh-d').get();
    expect(byText(`${PREFIX}.skip.mr_already_open.github`).get(alreadyOpen)).toBeInTheDocument();
    expect(ui.setUpManuallyLink.query(alreadyOpen)).not.toBeInTheDocument();

    const collision = ui.resultRow('acme/gh-e').get();
    expect(byText(`${PREFIX}.skip.workflow_collision`).get(collision)).toBeInTheDocument();
    expect(ui.setUpManuallyLink.get(collision)).toBeInTheDocument();

    const failed = ui.resultRow('acme/gh-f').get();
    expect(byText('GitHub answered with an error').get(failed)).toBeInTheDocument();
    expect(ui.mergeRequestLink.query(opened)).not.toBeInTheDocument();
  });

  it('keeps the words of GitLab for a GitLab run', async () => {
    ciConfigurationMock.setOutcomes({
      'gl-b': {
        error: null,
        skipReason: CiConfigurationSkipReason.MrAlreadyOpen,
        status: CiConfigurationItemStatus.Skipped,
      },
    });
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a', 'gl-b'] });

    renderCiConfigurationFlow(['/?ciRun=run-done']);

    const opened = await ui.resultRow('acme/gl-a').find();
    expect(ui.mergeRequestLink.get(opened)).toHaveAttribute(
      'href',
      'https://gitlab.example.com/acme/gl-a/-/merge_requests/1',
    );
    expect(ui.pullRequestLink.query(opened)).not.toBeInTheDocument();
    expect(
      byText(`${PREFIX}.skip.mr_already_open`).get(ui.resultRow('acme/gl-b').get()),
    ).toBeInTheDocument();
    expect(ui.runModal.byText(`${PREFIX}.run.description.github`).query()).not.toBeInTheDocument();
  });

  it('says which platform the dry run of a GitHub run is about', async () => {
    ciConfigurationMock.seedRun({
      dryRun: true,
      id: 'run-dry',
      polls: 5,
      projectKeys: ['gh-c'],
      provider: CiConfigurationProvider.Github,
    });

    renderCiConfigurationFlow(['/?ciRun=run-dry']);

    expect(await ui.runModal.byText(`${PREFIX}.run.dry_run.github`).find()).toBeInTheDocument();
    expect(await byText(`${PREFIX}.item.would_open.github`).find()).toBeInTheDocument();
  });
});
