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
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingCiPlatformsQuery } from '~adapters/queries/onboarding';
import { byRole, byText } from '~shared/helpers/testSelector';
import {
  GITHUB_SETTING,
  GITLAB_SETTING,
  mockSqServerCiPlatforms,
  openConfigureProjectsModal,
  renderCiConfigurationFlow,
  setupCiConfigurationMocks,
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

const scanStatusFilter = byRole('combobox', {
  name: 'onboarding_dashboard.projects.filter.scan_status.label',
});
const scannedOption = byRole('option', { name: 'onboarding_dashboard.projects.filter.scanned' });

function mockCiPlatforms(result: ReturnType<typeof useOnboardingCiPlatformsQuery>) {
  jest.mocked(useOnboardingCiPlatformsQuery).mockReturnValue(result);
}

beforeEach(() => {
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  mockCiPlatforms(mockSqServerCiPlatforms(GITLAB_SETTING));
});

it('offers no selection while the server cannot run CI configurations', async () => {
  ciConfigurationMock.setCapabilities({ runs: false });
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  expect(await ui.projectsTable.byText('gl-a').find()).toBeInTheDocument();
  expect(ui.projectsTable.byRole('checkbox').queryAll()).toHaveLength(0);
  expect(ui.configureCiButton.query()).not.toBeInTheDocument();
});

it('offers no selection when the capabilities are not served at all', async () => {
  ciConfigurationMock.setCapabilities(null);
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  expect(await ui.projectsTable.byText('gl-a').find()).toBeInTheDocument();
  expect(ui.projectsTable.byRole('checkbox').queryAll()).toHaveLength(0);
  expect(ui.configureCiButton.query()).not.toBeInTheDocument();
});

it('offers no selection while there is no GitLab configuration to act through', async () => {
  mockCiPlatforms(mockSqServerCiPlatforms());
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  expect(await ui.projectsTable.byText('gl-a').find()).toBeInTheDocument();
  expect(ui.projectsTable.byRole('checkbox').queryAll()).toHaveLength(0);
  expect(ui.configureCiButton.query()).not.toBeInTheDocument();
});

it('offers no selection to a reader who may not create projects', async () => {
  jest.mocked(useCanCreateProjects).mockReturnValue(false);
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  expect(await ui.projectsTable.byText('gl-a').find()).toBeInTheDocument();
  expect(ui.projectsTable.byRole('checkbox').queryAll()).toHaveLength(0);
});

it('lets a GitLab project that was never analyzed be selected', async () => {
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  const first = await ui.selectProject('gl-a').find();

  for (const checkbox of [first, ui.selectProject('gl-b').get()]) {
    expect(checkbox).not.toHaveAttribute('aria-disabled', 'true');
    expect(checkbox).not.toHaveAttribute('title');
  }
});

it('disables the other projects and says why', async () => {
  const { user } = renderCiConfigurationFlow(['/'], {
    pointerEventsCheck: PointerEventsCheckLevel.Never,
  });

  await openConfigureProjectsModal(user);

  const onGithub = await ui.selectProject('gh-c').find();
  expect(onGithub).toHaveAttribute('aria-disabled', 'true');
  expect(onGithub).toHaveAttribute(
    'title',
    'onboarding_dashboard.ci_configuration.selection.blocked.not_gitlab',
  );

  const analyzed = ui.selectProject('gl-done').get();
  expect(analyzed).toHaveAttribute('aria-disabled', 'true');
  expect(analyzed).toHaveAttribute(
    'title',
    'onboarding_dashboard.ci_configuration.selection.blocked.already_analyzed',
  );

  await user.click(onGithub);
  expect(ui.selectionSummary(1).query()).not.toBeInTheDocument();
  expect(onGithub).not.toBeChecked();
});

it('keeps "Configure CI" out of reach until a project is selected', async () => {
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);

  expect(await ui.selectionHint.find()).toBeInTheDocument();
  expect(ui.configureCiButton.get()).toBeDisabled();

  await user.click(ui.selectProject('gl-a').get());

  expect(ui.selectionSummary(1).get()).toBeInTheDocument();
  expect(ui.selectionHint.query()).not.toBeInTheDocument();
  expect(ui.configureCiButton.get()).toBeEnabled();
});

it('shows the state of the page in the select-all box', async () => {
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);
  await ui.selectProject('gl-a').find();
  expect(ui.selectPage.get()).not.toBeChecked();
  expect(ui.selectPage.get()).not.toBePartiallyChecked();

  await user.click(ui.selectProject('gl-a').get());
  expect(ui.selectPage.get()).toBePartiallyChecked();

  await user.click(ui.selectProject('gl-b').get());
  expect(ui.selectPage.get()).toBeChecked();
  expect(ui.selectionSummary(2).get()).toBeInTheDocument();

  await user.click(ui.selectProject('gl-b').get());
  expect(ui.selectPage.get()).toBePartiallyChecked();
});

it('selects every eligible project of the page at once, and only those', async () => {
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);
  await ui.selectProject('gl-a').find();

  await user.click(ui.selectPage.get());

  expect(ui.selectProject('gl-a').get()).toBeChecked();
  expect(ui.selectProject('gl-b').get()).toBeChecked();
  expect(ui.selectProject('gh-c').get()).not.toBeChecked();
  expect(ui.selectProject('gl-done').get()).not.toBeChecked();
  expect(ui.selectionSummary(2).get()).toBeInTheDocument();

  await user.click(ui.selectPage.get());

  expect(ui.selectProject('gl-a').get()).not.toBeChecked();
  expect(ui.selectProject('gl-b').get()).not.toBeChecked();
  expect(ui.configureCiButton.get()).toBeDisabled();
});

it('keeps the selection while the filters change the page', async () => {
  const { user } = renderCiConfigurationFlow();

  await openConfigureProjectsModal(user);
  await user.click(await ui.selectProject('gl-a').find());

  await user.click(scanStatusFilter.get());
  await user.click(await scannedOption.find());

  await ui.projectsTable.byText('gl-done').find();
  expect(ui.selectionSummary(1).get()).toBeInTheDocument();
});

describe('on GitLab and GitHub', () => {
  const BLOCKED = 'onboarding_dashboard.ci_configuration.selection.blocked';
  const singlePlatformNote = byText(
    'onboarding_dashboard.ci_configuration.selection.single_platform',
  );

  beforeEach(() => {
    mockCiPlatforms(mockSqServerCiPlatforms(GITLAB_SETTING, GITHUB_SETTING));
  });

  it('lets a GitHub project that was never analyzed be selected', async () => {
    const { user } = renderCiConfigurationFlow();

    await openConfigureProjectsModal(user);

    const onGithub = await ui.selectProject('gh-c').find();
    expect(onGithub).not.toHaveAttribute('aria-disabled', 'true');
    expect(onGithub).not.toHaveAttribute('title');

    await user.click(onGithub);

    expect(onGithub).toBeChecked();
    expect(ui.selectionSummary(1).get()).toBeInTheDocument();
    expect(ui.configureCiButton.get()).toBeEnabled();
  });

  it('still refuses the other platforms, and the projects that were analyzed', async () => {
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);

    const onBitbucket = await ui.selectProject('bb-e').find();
    expect(onBitbucket).toHaveAttribute('aria-disabled', 'true');
    expect(onBitbucket).toHaveAttribute('title', `${BLOCKED}.unsupported_platform`);
    expect(ui.selectProject('gl-done').get()).toHaveAttribute(
      'title',
      `${BLOCKED}.already_analyzed`,
    );
  });

  it('asks for GitHub projects in the hint', async () => {
    const { user } = renderCiConfigurationFlow();

    await openConfigureProjectsModal(user);

    expect(
      await byText('onboarding_dashboard.ci_configuration.selection.hint.with_github').find(),
    ).toBeInTheDocument();
    expect(ui.selectionHint.query()).not.toBeInTheDocument();
    expect(singlePlatformNote.query()).not.toBeInTheDocument();
  });

  it('holds the projects of the other platform back once a project is selected', async () => {
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);
    await user.click(await ui.selectProject('gl-a').find());

    for (const key of ['gh-c', 'gh-d']) {
      const onGithub = ui.selectProject(key).get();
      expect(onGithub).toHaveAttribute('aria-disabled', 'true');
      expect(onGithub).toHaveAttribute('title', `${BLOCKED}.other_platform`);
    }
    expect(ui.selectProject('gl-b').get()).not.toHaveAttribute('aria-disabled', 'true');
    expect(singlePlatformNote.get()).toBeInTheDocument();

    await user.click(ui.selectProject('gh-c').get());

    expect(ui.selectProject('gh-c').get()).not.toBeChecked();
    expect(ui.selectionSummary(1).get()).toBeInTheDocument();
  });

  it('frees the other platform once the selection is empty again', async () => {
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);
    await user.click(await ui.selectProject('gl-a').find());
    expect(ui.selectProject('gh-c').get()).toHaveAttribute('aria-disabled', 'true');

    await user.click(ui.selectProject('gl-a').get());

    expect(ui.selectProject('gh-c').get()).not.toHaveAttribute('aria-disabled', 'true');
    expect(singlePlatformNote.query()).not.toBeInTheDocument();

    await user.click(ui.selectProject('gh-c').get());

    expect(ui.selectProject('gl-a').get()).toHaveAttribute('title', `${BLOCKED}.other_platform`);
    expect(ui.selectProject('gl-b').get()).toHaveAttribute('aria-disabled', 'true');
  });

  it('selects the page for the platform of the first eligible project', async () => {
    const { user } = renderCiConfigurationFlow();

    await openConfigureProjectsModal(user);
    await ui.selectProject('gl-a').find();

    await user.click(ui.selectPage.get());

    expect(ui.selectProject('gl-a').get()).toBeChecked();
    expect(ui.selectProject('gl-b').get()).toBeChecked();
    expect(ui.selectProject('gh-c').get()).not.toBeChecked();
    expect(ui.selectProject('gh-d').get()).not.toBeChecked();
    expect(ui.selectionSummary(2).get()).toBeInTheDocument();
    expect(ui.selectPage.get()).toBeChecked();
  });

  it('selects the page for the platform of the selection', async () => {
    const { user } = renderCiConfigurationFlow();

    await openConfigureProjectsModal(user);
    await user.click(await ui.selectProject('gh-c').find());

    expect(ui.selectPage.get()).toBePartiallyChecked();

    await user.click(ui.selectPage.get());

    expect(ui.selectProject('gh-c').get()).toBeChecked();
    expect(ui.selectProject('gh-d').get()).toBeChecked();
    expect(ui.selectProject('gl-a').get()).not.toBeChecked();
    expect(ui.selectProject('gl-b').get()).not.toBeChecked();
    expect(ui.selectionSummary(2).get()).toBeInTheDocument();
  });

  it('offers no GitHub project while the server does not list GitHub', async () => {
    ciConfigurationMock.setCapabilities({ providers: ['GITLAB'] });
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);

    const onGithub = await ui.selectProject('gh-c').find();
    expect(onGithub).toHaveAttribute('aria-disabled', 'true');
    expect(onGithub).toHaveAttribute('title', `${BLOCKED}.not_gitlab`);
    expect(ui.selectProject('gl-a').get()).not.toHaveAttribute('aria-disabled', 'true');
    expect(ui.selectionHint.get()).toBeInTheDocument();

    await user.click(ui.selectProject('gl-a').get());

    expect(singlePlatformNote.query()).not.toBeInTheDocument();
  });

  it('offers no GitHub project while there is no GitHub configuration to act through', async () => {
    mockCiPlatforms(mockSqServerCiPlatforms(GITLAB_SETTING));
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);

    expect(await ui.selectProject('gh-c').find()).toHaveAttribute('aria-disabled', 'true');
    expect(ui.selectProject('gl-a').get()).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('offers only GitHub projects when the server lists nothing else', async () => {
    ciConfigurationMock.setCapabilities({ providers: ['GITHUB'] });
    const { user } = renderCiConfigurationFlow(['/'], {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });

    await openConfigureProjectsModal(user);

    expect(await ui.selectProject('gh-c').find()).not.toHaveAttribute('aria-disabled', 'true');
    expect(ui.selectProject('gl-a').get()).toHaveAttribute('aria-disabled', 'true');
  });

  it('offers no selection while the server lists no platform', async () => {
    ciConfigurationMock.setCapabilities({ providers: [] });
    const { user } = renderCiConfigurationFlow();

    await openConfigureProjectsModal(user);

    expect(await ui.projectsTable.byText('gl-a').find()).toBeInTheDocument();
    expect(ui.projectsTable.byRole('checkbox').queryAll()).toHaveLength(0);
    expect(ui.configureCiButton.query()).not.toBeInTheDocument();
  });
});
