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

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { byLabelText, byRole, byText } from '~shared/helpers/testSelector';
import { getGithubRepositories } from '~sq-server-commons/api/alm-integrations';
import AlmIntegrationsServiceMock from '~sq-server-commons/api/mocks/AlmIntegrationsServiceMock';
import DopTranslationServiceMock from '~sq-server-commons/api/mocks/DopTranslationServiceMock';
import NewCodeDefinitionServiceMock from '~sq-server-commons/api/mocks/NewCodeDefinitionServiceMock';
import { mockGitHubRepository } from '~sq-server-commons/helpers/mocks/alm-integrations';
import { renderApp } from '~sq-server-commons/helpers/testReactTestingUtils';
import CreateProjectPage from '../CreateProjectPage';

jest.mock('~sq-server-commons/api/alm-integrations');
jest.mock('~sq-server-commons/api/alm-settings');

const original = window.location;

let almIntegrationHandler: AlmIntegrationsServiceMock;
let dopTranslationHandler: DopTranslationServiceMock;
let newCodePeriodHandler: NewCodeDefinitionServiceMock;

const ui = {
  githubCreateProjectButton: byText('onboarding.create_project.select_method.github'),
  instanceSelector: byRole('combobox', { name: /alm.configuration.selector.label/ }),
  loadingRepositories: byText('onboarding.create_project.github.loading_repositories'),
  organizationSelector: byLabelText('onboarding.create_project.github.choose_organization'),
  project1: byRole('listitem', { name: /^Github repo 1/ }),
  project1Checkbox: byRole('listitem', { name: /^Github repo 1/ }).byRole('checkbox'),
  project2: byRole('listitem', { name: /^Github repo 2/ }),
  project2Checkbox: byRole('listitem', { name: /^Github repo 2/ }).byRole('checkbox'),
  project3: byRole('listitem', { name: /^Github repo 3/ }),
  project3Checkbox: byRole('listitem', { name: /^Github repo 3/ }).byRole('checkbox'),
  checkAll: byRole('checkbox', { name: 'onboarding.create_project.select_all_repositories' }),
  importButton: byRole('button', { name: 'onboarding.create_project.import' }),
  backButton: byRole('button', { name: 'back' }),
  newCodeTitle: byRole('heading', {
    name: 'onboarding.create_x_project.new_code_definition.title.1',
  }),
  newCodeMultipleProjectTitle: byRole('heading', {
    name: 'onboarding.create_x_project.new_code_definition.title.2',
  }),
  changePeriodLaterInfo: byText('onboarding.create_projects.new_code_definition.change_info'),
  createProjectButton: byRole('button', {
    name: 'onboarding.create_project.new_code_definition.create_x_projects.1',
  }),
  createProjectsButton: byRole('button', {
    name: 'onboarding.create_project.new_code_definition.create_x_projects.2',
  }),
  globalSettingRadio: byRole('radio', { name: 'project_baseline.global_setting' }),
  createErrorMessage: byText('onboarding.create_project.github.warning.message'),
};
let consoleWarnSpy: jest.SpyInstance;
beforeAll(() => {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { replace: jest.fn() },
  });
  almIntegrationHandler = new AlmIntegrationsServiceMock();
  dopTranslationHandler = new DopTranslationServiceMock();
  newCodePeriodHandler = new NewCodeDefinitionServiceMock();
});

beforeEach(() => {
  jest.clearAllMocks();
  almIntegrationHandler.reset();
  dopTranslationHandler.reset();
  newCodePeriodHandler.reset();
  consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  consoleWarnSpy.mockRestore();
});

afterAll(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

it('should redirect to github authorization page when not already authorized', async () => {
  const user = userEvent.setup();
  renderCreateProject('project/create?mode=github');

  expect(await screen.findByText('onboarding.create_project.github.title')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('alm.configuration.selector.placeholder')).toBeInTheDocument();
  expect(ui.instanceSelector.get()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-github-1/ }).get());

  expect(window.location.replace).toHaveBeenCalled();
});

it('should not redirect to github when url is malformated', async () => {
  const user = userEvent.setup();
  renderCreateProject('project/create?mode=github');

  expect(await screen.findByText('onboarding.create_project.github.title')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('alm.configuration.selector.placeholder')).toBeInTheDocument();
  expect(ui.instanceSelector.get()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-github-3/ }).get());

  expect(await ui.createErrorMessage.find()).toBeInTheDocument();

  expect(window.location.replace).not.toHaveBeenCalled();
});

it('should resolve mode and dopSetting from the state param and show import project feature', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });

  const state = btoa(
    JSON.stringify({ app: 'github_project_import', dopSetting: 'conf-github-2', mode: 'github' }),
  );
  renderCreateProject(`project/create?code=213321213&state=${state}`);

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(await ui.project1.find()).toBeInTheDocument();
});

it('should preselect the only organization and show a loading indicator while its repositories load', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });

  let resolveRepositories: (() => void) | undefined;
  jest.mocked(getGithubRepositories).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveRepositories = () => {
          resolve(almIntegrationHandler.getGithubRepositories());
        };
      }),
  );

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.loadingRepositories.find()).toBeInTheDocument();
  expect(ui.project1.query()).not.toBeInTheDocument();

  resolveRepositories?.();

  expect(await ui.project1.find()).toBeInTheDocument();
  expect(ui.loadingRepositories.query()).not.toBeInTheDocument();
});

it('should show import project feature when the authentication is successful', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  const user = userEvent.setup();

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(await ui.project1.find()).toBeInTheDocument();
  expect(ui.project2.get()).toBeInTheDocument();
  expect(ui.checkAll.get()).not.toBeChecked();

  expect(ui.project1Checkbox.get()).toBeChecked();
  expect(ui.project1Checkbox.get()).toBeDisabled();

  expect(
    ui.project1.byText('onboarding.create_project.repository_imported').get(),
  ).toBeInTheDocument();

  expect(ui.project1.byRole('link', { name: /Github repo 1/ }).get()).toBeInTheDocument();
  expect(ui.project1.byRole('link', { name: /Github repo 1/ }).get()).toHaveAttribute(
    'href',
    '/project/overview?id=key123',
  );

  expect(ui.project2Checkbox.get()).not.toBeChecked();
  expect(ui.project2Checkbox.get()).toBeEnabled();

  expect(ui.importButton.get()).toBeDisabled();
  await user.click(ui.project2Checkbox.get());
  await waitFor(() => {
    expect(ui.checkAll.get()).toBeChecked();
  });

  expect(ui.importButton.get()).toBeInTheDocument();
  await user.click(ui.importButton.get());

  expect(await ui.newCodeTitle.find()).toBeInTheDocument();

  await user.click(ui.globalSettingRadio.get());

  expect(ui.createProjectButton.get()).toBeEnabled();
  await user.click(ui.createProjectButton.get());

  expect(await screen.findByText('/project/overview?id=key')).toBeInTheDocument();
});

it('should import several projects', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  const user = userEvent.setup();

  almIntegrationHandler.setGithubRepositories([
    mockGitHubRepository({ id: '1', name: 'Github repo 1', key: 'key1' }),
    mockGitHubRepository({ id: '2', name: 'Github repo 2', key: 'key2' }),
    mockGitHubRepository({ id: '3', name: 'Github repo 3', key: 'key3' }),
  ]);

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(await ui.project1.find()).toBeInTheDocument();
  expect(ui.project1Checkbox.get()).not.toBeChecked();
  expect(ui.project2Checkbox.get()).not.toBeChecked();
  expect(ui.project3Checkbox.get()).not.toBeChecked();
  expect(ui.checkAll.get()).not.toBeChecked();
  expect(ui.importButton.get()).toBeDisabled();

  await user.click(ui.project1Checkbox.get());

  expect(ui.project1Checkbox.get()).toBeChecked();
  expect(ui.project2Checkbox.get()).not.toBeChecked();
  expect(ui.project3Checkbox.get()).not.toBeChecked();
  expect(ui.checkAll.get()).not.toBeChecked();
  expect(ui.importButton.get()).toBeInTheDocument();

  await user.click(ui.checkAll.get());

  expect(ui.project1Checkbox.get()).toBeChecked();
  expect(ui.project2Checkbox.get()).toBeChecked();
  expect(ui.project3Checkbox.get()).toBeChecked();
  expect(ui.checkAll.get()).toBeChecked();
  expect(ui.importButton.get()).toBeInTheDocument();

  await user.click(ui.checkAll.get());

  expect(ui.project1Checkbox.get()).not.toBeChecked();
  expect(ui.project2Checkbox.get()).not.toBeChecked();
  expect(ui.project3Checkbox.get()).not.toBeChecked();
  expect(ui.checkAll.get()).not.toBeChecked();
  expect(ui.importButton.get()).toBeDisabled();

  await user.click(ui.project1Checkbox.get());
  await user.click(ui.project2Checkbox.get());

  expect(ui.importButton.get()).toBeInTheDocument();
  await user.click(ui.importButton.get());

  expect(await ui.newCodeMultipleProjectTitle.find()).toBeInTheDocument();
  expect(ui.changePeriodLaterInfo.get()).toBeInTheDocument();
  expect(ui.createProjectsButton.get()).toBeDisabled();

  await user.click(ui.backButton.get());
  expect(ui.project1Checkbox.get()).toBeChecked();
  expect(ui.project2Checkbox.get()).toBeChecked();
  expect(ui.project3Checkbox.get()).not.toBeChecked();
  expect(ui.importButton.get()).toBeInTheDocument();
  await user.click(ui.importButton.get());

  expect(await ui.newCodeMultipleProjectTitle.find()).toBeInTheDocument();

  await user.click(ui.globalSettingRadio.get());
  expect(ui.createProjectsButton.get()).toBeEnabled();
  await user.click(ui.createProjectsButton.get());

  expect(await screen.findByText('/projects?sort=-creation_date')).toBeInTheDocument();
});

it('should show search filter when the authentication is successful', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  const user = userEvent.setup();
  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  const inputSearch = screen.getByRole('searchbox');
  await user.click(inputSearch);
  await user.keyboard('search');

  await waitFor(() => {
    expect(getGithubRepositories).toHaveBeenLastCalledWith({
      almSetting: 'conf-github-2',
      organization: 'org-1',
      page: 1,
      pageSize: 25,
      query: 'search',
    });
  });
});

it('should paginate repositories', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  const user = userEvent.setup();
  almIntegrationHandler.createRandomGithubRepositoriessWithLoadMore(10, 90);

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(await byRole('button', { name: 'pagination.page_x.2' }).find()).toBeInTheDocument();
  expect(byRole('button', { name: 'show_more' }).query()).not.toBeInTheDocument();

  almIntegrationHandler.createRandomGithubRepositoriessWithLoadMore(10, 90);
  await user.click(byRole('button', { name: 'pagination.page_x.2' }).get());

  expect(getGithubRepositories).toHaveBeenLastCalledWith({
    almSetting: 'conf-github-2',
    organization: 'org-1',
    page: 2,
    pageSize: 25,
    query: '',
  });
});

it('should not show pagination when all repositories fit on one page', async () => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  almIntegrationHandler.createRandomGithubRepositoriessWithLoadMore(10, 10);

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(await screen.findAllByRole('checkbox')).not.toHaveLength(0);
  expect(byRole('button', { name: 'pagination.page_x.2' }).query()).not.toBeInTheDocument();
});

it('should show no result message when there are no projects', async () => {
  almIntegrationHandler.setGithubRepositories([]);

  renderCreateProject('project/create?mode=github&dopSetting=conf-github-2&code=213321213');

  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  expect(screen.getByText('no_results')).toBeInTheDocument();
});

function renderCreateProject(navigateTo?: string) {
  renderApp('project/create', <CreateProjectPage />, {
    navigateTo,
  });
}
