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

import userEvent from '@testing-library/user-event';
import { ReactElement } from 'react';
import { SCANNER_AUTOCONFIG_ENABLED } from '~shared/components/onboarding/scannerAutoConfig';
import { byRole } from '~shared/helpers/testSelector';
import AlmSettingsServiceMock from '../../../api/mocks/AlmSettingsServiceMock';
import { LanguagesServiceMock } from '../../../api/mocks/LanguagesServiceMock';
import SettingsServiceMock from '../../../api/mocks/SettingsServiceMock';
import UserTokensMock from '../../../api/mocks/UserTokensMock';
import { mockComponent } from '../../../helpers/mocks/component';
import { mockLoggedInUser } from '../../../helpers/testMocks';
import { renderApp } from '../../../helpers/testReactTestingUtils';
import { AlmKeys } from '../../../types/alm-settings';
import { Feature } from '../../../types/features';
import AzurePipelinesTutorial from '../azure-pipelines/AzurePipelinesTutorial';
import BitbucketPipelinesTutorial from '../bitbucket-pipelines/BitbucketPipelinesTutorial';
import GitHubActionTutorial from '../github-action/GitHubActionTutorial';
import GitLabCITutorial from '../gitlabci/GitLabCITutorial';
import JenkinsTutorial from '../jenkins/JenkinsTutorial';
import { getTutorialBuildButtons } from '../test-utils';

jest.mock('../../../api/settings');

const settingsMock = new SettingsServiceMock();
const tokenMock = new UserTokensMock();
const almMock = new AlmSettingsServiceMock();
const languagesService = new LanguagesServiceMock();

afterEach(() => {
  settingsMock.reset();
  tokenMock.reset();
  almMock.reset();
  languagesService.reset();
});

const baseUrl = 'http://localhost:9000';
const currentUser = mockLoggedInUser();
const component = mockComponent({ configuration: { showSettings: true } });

const ui = {
  jenkinsGitHubButton: byRole('radio', { name: `alm.${AlmKeys.GitHub}.long` }),
  toggle: byRole('switch', { name: 'onboarding.scanner_autoconfig.toggle' }),
  ...getTutorialBuildButtons(),
};

/**
 * For each CI, a snippet that only appears in the Maven specific instructions and one that
 * only appears in the default instructions shown for the "Other" build tool.
 */
const CI_TUTORIALS: Array<{
  defaultSnippet: string;
  mavenSnippet: string;
  name: string;
  render: () => ReactElement;
  selectCiPlatform?: (user: ReturnType<typeof userEvent.setup>) => Promise<void>;
}> = [
  {
    name: 'GitHub Actions',
    mavenSnippet: 'sonar-maven-plugin',
    defaultSnippet: 'SonarSource/sonarqube-scan-action',
    render: () => (
      <GitHubActionTutorial
        baseUrl={baseUrl}
        component={component}
        currentUser={currentUser}
        mainBranchName="main"
      />
    ),
  },
  {
    name: 'GitLab CI',
    mavenSnippet: 'sonar-maven-plugin',
    defaultSnippet: 'sonar-scanner -Dsonar.host.url',
    render: () => (
      <GitLabCITutorial baseUrl={baseUrl} component={component} currentUser={currentUser} />
    ),
  },
  {
    name: 'Bitbucket Pipelines',
    mavenSnippet: 'sonar-maven-plugin',
    defaultSnippet: 'sonarsource/sonarqube-scan',
    render: () => (
      <BitbucketPipelinesTutorial
        baseUrl={baseUrl}
        component={component}
        currentUser={currentUser}
        mainBranchName="main"
      />
    ),
  },
  {
    name: 'Azure Pipelines',
    mavenSnippet: 'BranchAnalysis.java_installer.title',
    defaultSnippet: 'BranchAnalysis.manual.sentence',
    render: () => (
      <AzurePipelinesTutorial baseUrl={baseUrl} component={component} currentUser={currentUser} />
    ),
  },
  {
    name: 'Jenkins',
    mavenSnippet: 'sonar-maven-plugin',
    defaultSnippet: 'bin/sonar-scanner',
    render: () => <JenkinsTutorial baseUrl={baseUrl} component={component} />,
    selectCiPlatform: async (user) => {
      await user.click(await ui.jenkinsGitHubButton.find());
    },
  },
];

describe.each(CI_TUTORIALS)('$name', (ci) => {
  async function setup(user: ReturnType<typeof userEvent.setup>) {
    renderApp('/', ci.render(), { featureList: [Feature.BranchSupport] });
    if (ci.selectCiPlatform) {
      await ci.selectCiPlatform(user);
    }
    await user.click(await ui.mavenBuildButton.find());
  }

  it('offers the automatic configuration opt-in only for the supported build tools', async () => {
    const user = userEvent.setup();
    await setup(user);

    expect(await ui.toggle.find()).not.toBeChecked();

    await user.click(ui.dotnetBuildButton.get());
    expect(ui.toggle.query()).not.toBeInTheDocument();

    await user.click(ui.gradleBuildButton.get());
    expect(await ui.toggle.find()).toBeVisible();
  });

  it('shows the build tool instructions while the opt-in is off', async () => {
    const user = userEvent.setup();
    await setup(user);

    expect(await ui.toggle.find()).not.toBeChecked();
    expect(document.body).toHaveTextContent(ci.mavenSnippet);
    expect(document.body).not.toHaveTextContent(ci.defaultSnippet);
  });

  it('shows the default instructions while the opt-in is on, and switches back when it is turned off', async () => {
    const user = userEvent.setup();
    settingsMock.set(SCANNER_AUTOCONFIG_ENABLED, 'true');
    await setup(user);

    expect(await ui.toggle.find()).toBeChecked();
    expect(document.body).toHaveTextContent(ci.defaultSnippet);
    expect(document.body).not.toHaveTextContent(ci.mavenSnippet);

    await user.click(ui.toggle.get());

    expect(await ui.toggle.find()).not.toBeChecked();
    expect(document.body).toHaveTextContent(ci.mavenSnippet);
    expect(document.body).not.toHaveTextContent(ci.defaultSnippet);
  });

  it('ignores a stored opt-in for build tools that do not support it', async () => {
    const user = userEvent.setup();
    settingsMock.set(SCANNER_AUTOCONFIG_ENABLED, 'true');
    await setup(user);
    await user.click(await ui.dotnetBuildButton.find());

    expect(ui.toggle.query()).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(ci.defaultSnippet);
  });
});
