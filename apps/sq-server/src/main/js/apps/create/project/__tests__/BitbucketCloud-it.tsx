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

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { byRole, byText } from '~shared/helpers/testSelector';
import {
  importBitbucketCloudRepository,
  searchForBitbucketCloudRepositories,
} from '~sq-server-commons/api/alm-integrations';
import AlmIntegrationsServiceMock from '~sq-server-commons/api/mocks/AlmIntegrationsServiceMock';
import DopTranslationServiceMock from '~sq-server-commons/api/mocks/DopTranslationServiceMock';
import NewCodeDefinitionServiceMock from '~sq-server-commons/api/mocks/NewCodeDefinitionServiceMock';
import { mockBitbucketCloudRepository } from '~sq-server-commons/helpers/mocks/alm-integrations';
import { renderApp } from '~sq-server-commons/helpers/testReactTestingUtils';
import { CreateProjectModes } from '~sq-server-commons/types/create-project';
import { Feature } from '~sq-server-commons/types/features';
import CreateProjectPage from '../CreateProjectPage';
import { REPOSITORY_PAGE_SIZE } from '../constants';

jest.mock('~sq-server-commons/api/alm-integrations');
jest.mock('~sq-server-commons/api/alm-settings');

let almIntegrationHandler: AlmIntegrationsServiceMock;
let dopTranslationHandler: DopTranslationServiceMock;
let newCodePeriodHandler: NewCodeDefinitionServiceMock;

const ui = {
  bitbucketCloudCreateProjectButton: byText(
    'onboarding.create_project.select_method.bitbucketcloud',
  ),
  bitbucketCloudOnboardingTitle: byRole('heading', {
    name: 'onboarding.create_project.bitbucketcloud.title',
  }),
  cancelButton: byRole('button', { name: 'cancel' }),
  instanceSelector: byRole('combobox', { name: /alm.configuration.selector.label/ }),
  monorepoSetupLink: byRole('link', {
    name: 'onboarding.create_project.subtitle_monorepo_setup_link',
  }),
  monorepoTitle: byRole('heading', {
    name: 'onboarding.create_project.monorepo.title.alm.bitbucketcloud',
  }),
  password: byRole('textbox', {
    name: /onboarding\.create_project\.bitbucket_cloud\.enter_api_token/,
  }),
  patFormTitle: byText('onboarding.create_project.pat_form.title'),
  personalAccessTokenInput: byRole('textbox', {
    name: /onboarding.create_project.enter_pat/,
  }),
  repo1Checkbox: byRole('listitem', { name: /BitbucketCloud Repo 1/ }).byRole('checkbox'),
  repo2Checkbox: byRole('listitem', { name: /BitbucketCloud Repo 2/ }).byRole('checkbox'),
  repo3Checkbox: byRole('listitem', { name: /BitbucketCloud Repo 3/ }).byRole('checkbox'),
  resetPatLink: byRole('link', {
    name: 'onboarding.create_project.bitbucketcloud.subtitle.reset_pat',
  }),
  savePatButton: byRole('button', { name: 'save' }),
  selectAll: byRole('checkbox', { name: 'onboarding.create_project.select_all_repositories' }),
  userName: byRole('textbox', {
    name: /onboarding\.create_project\.bitbucket_cloud\.enter_username/,
  }),
};

const original = globalThis.location;

beforeAll(() => {
  almIntegrationHandler = new AlmIntegrationsServiceMock();
  dopTranslationHandler = new DopTranslationServiceMock();
  newCodePeriodHandler = new NewCodeDefinitionServiceMock();
});

beforeEach(() => {
  jest.clearAllMocks();
  almIntegrationHandler.reset();
  dopTranslationHandler.reset();
  newCodePeriodHandler.reset();
});

afterAll(() => {
  Object.defineProperty(globalThis, 'location', { configurable: true, value: original });
});

it('should ask for PAT when it is not set yet and show the import project feature afterwards', async () => {
  const user = userEvent.setup();
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-1/ }).get());

  expect(
    await screen.findByText('onboarding.create_project.bitbucket_cloud.enter_api_token'),
  ).toBeInTheDocument();
  expect(
    screen.getByText('onboarding.create_project.enter_password.instructions.bitbucket_cloud'),
  ).toBeInTheDocument();

  expect(
    screen.getByText('onboarding.create_project.pat.expired.info_message'),
  ).toBeInTheDocument();

  expect(screen.getByRole('button', { name: 'save' })).toBeDisabled();

  await user.click(ui.userName.get());
  await user.type(ui.userName.get(), 'username');

  expect(ui.userName.get()).toHaveValue('username');

  await user.click(ui.password.get());
  await user.type(ui.password.get(), 'password');

  expect(ui.password.get()).toHaveValue('password');

  expect(screen.getByRole('button', { name: 'save' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'save' }));

  expect(await screen.findByText('BitbucketCloud Repo 1')).toBeInTheDocument();
  expect(screen.getByText('BitbucketCloud Repo 2')).toBeInTheDocument();
});

it('should show import project feature when PAT is already set', async () => {
  const user = userEvent.setup();
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-2/ }).get());

  expect(await screen.findByText('BitbucketCloud Repo 1')).toBeInTheDocument();
  expect(screen.getByText('BitbucketCloud Repo 2')).toBeInTheDocument();

  const projectItem = screen.getByRole('listitem', { name: /BitbucketCloud Repo 1/ });
  expect(
    within(projectItem).getByText('onboarding.create_project.repository_imported'),
  ).toBeInTheDocument();

  expect(
    within(projectItem).getByRole('link', { name: /BitbucketCloud Repo 1/ }),
  ).toBeInTheDocument();
  expect(within(projectItem).getByRole('link', { name: /BitbucketCloud Repo 1/ })).toHaveAttribute(
    'href',
    '/project/overview?id=key',
  );

  expect(screen.getByRole('button', { name: 'onboarding.create_project.import' })).toBeDisabled();

  await user.click(ui.repo2Checkbox.get());
  await user.click(screen.getByRole('button', { name: 'onboarding.create_project.import' }));

  expect(
    screen.getByRole('heading', {
      name: 'onboarding.create_x_project.new_code_definition.title.1',
    }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('radio', { name: 'project_baseline.global_setting' }));
  await user.click(
    screen.getByRole('button', {
      name: 'onboarding.create_project.new_code_definition.create_x_projects.1',
    }),
  );

  expect(await screen.findByText('/project/overview?id=key')).toBeInTheDocument();
});

it('should import several repositories at once', async () => {
  const user = userEvent.setup();
  almIntegrationHandler.setBitbucketCloudRepositories([
    mockBitbucketCloudRepository({
      uuid: 1,
      name: 'BitbucketCloud Repo 1',
      slug: 'bitbucketcloud_repo_1',
      sqProjectKey: 'key',
    }),
    mockBitbucketCloudRepository({
      uuid: 2,
      name: 'BitbucketCloud Repo 2',
      slug: 'bitbucketcloud_repo_2',
    }),
    mockBitbucketCloudRepository({
      uuid: 3,
      name: 'BitbucketCloud Repo 3',
      slug: 'bitbucketcloud_repo_3',
    }),
  ]);
  renderCreateProject();

  await user.click(await ui.instanceSelector.find());
  await user.click(await byRole('option', { name: /conf-bitbucketcloud-2/ }).find());

  expect(await ui.repo2Checkbox.find()).toBeInTheDocument();
  const importButton = screen.getByRole('button', { name: 'onboarding.create_project.import' });

  // The already imported repository can't be selected
  expect(ui.repo1Checkbox.get()).toBeDisabled();
  expect(importButton).toBeDisabled();

  await user.click(ui.selectAll.get());
  expect(ui.repo2Checkbox.get()).toBeChecked();
  expect(ui.repo3Checkbox.get()).toBeChecked();
  expect(ui.selectAll.get()).toBeChecked();

  await user.click(ui.selectAll.get());
  expect(ui.repo2Checkbox.get()).not.toBeChecked();
  expect(ui.repo3Checkbox.get()).not.toBeChecked();
  expect(importButton).toBeDisabled();

  await user.click(ui.repo2Checkbox.get());
  await user.click(ui.repo3Checkbox.get());
  expect(importButton).toBeEnabled();
  await user.click(importButton);

  expect(
    await screen.findByRole('heading', {
      name: 'onboarding.create_x_project.new_code_definition.title.2',
    }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole('radio', { name: 'project_baseline.global_setting' }));
  await user.click(
    screen.getByRole('button', {
      name: 'onboarding.create_project.new_code_definition.create_x_projects.2',
    }),
  );

  await waitFor(() => {
    expect(importBitbucketCloudRepository).toHaveBeenCalledTimes(2);
  });
  expect(importBitbucketCloudRepository).toHaveBeenCalledWith(
    expect.objectContaining({
      almSetting: 'conf-bitbucketcloud-2',
      repositorySlug: 'bitbucketcloud_repo_2',
    }),
  );
  expect(importBitbucketCloudRepository).toHaveBeenCalledWith(
    expect.objectContaining({
      almSetting: 'conf-bitbucketcloud-2',
      repositorySlug: 'bitbucketcloud_repo_3',
    }),
  );
});

it('should show search filter when PAT is already set', async () => {
  const user = userEvent.setup();
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-2/ }).get());

  await waitFor(() => {
    expect(searchForBitbucketCloudRepositories).toHaveBeenLastCalledWith(
      'conf-bitbucketcloud-2',
      '',
      REPOSITORY_PAGE_SIZE,
      1,
    );
  });

  const inputSearch = screen.getByRole('searchbox', {
    name: 'onboarding.create_project.search_prompt search_input.minimum_characters.3',
  });
  await user.click(inputSearch);
  await user.type(inputSearch, 'search');

  await waitFor(() => {
    expect(searchForBitbucketCloudRepositories).toHaveBeenLastCalledWith(
      'conf-bitbucketcloud-2',
      'search',
      REPOSITORY_PAGE_SIZE,
      1,
    );
  });
});

it('should allow to reset PAT', async () => {
  const user = userEvent.setup();
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-2/ }).get());

  await user.click(await ui.resetPatLink.find());

  expect(await ui.patFormTitle.find()).toBeInTheDocument();

  expect(await ui.savePatButton.find()).toBeDisabled();

  await user.click(ui.cancelButton.get());

  expect(await screen.findByText('BitbucketCloud Repo 1')).toBeInTheDocument();
});

it('should show no result message when there are no projects', async () => {
  const user = userEvent.setup();
  almIntegrationHandler.setBitbucketCloudRepositories([]);
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-2/ }).get());

  expect(
    await screen.findByText('onboarding.create_project.bitbucketcloud.no_projects'),
  ).toBeInTheDocument();
});

it('should have load more', async () => {
  const user = userEvent.setup();
  almIntegrationHandler.createRandomBitbucketCloudProjectsWithLoadMore(
    REPOSITORY_PAGE_SIZE,
    REPOSITORY_PAGE_SIZE + 1,
  );
  renderCreateProject();

  expect(screen.getByText('onboarding.create_project.bitbucketcloud.title')).toBeInTheDocument();
  expect(await ui.instanceSelector.find()).toBeInTheDocument();

  await user.click(ui.instanceSelector.get());
  await user.click(byRole('option', { name: /conf-bitbucketcloud-2/ }).get());

  expect(await screen.findByRole('button', { name: 'show_more' })).toBeInTheDocument();

  /*
   * Next api call response will simulate reaching the last page so we can test the
   * loadmore button disapperance.
   */
  almIntegrationHandler.createRandomBitbucketCloudProjectsWithLoadMore(
    REPOSITORY_PAGE_SIZE + 1,
    REPOSITORY_PAGE_SIZE + 1,
  );
  await user.click(screen.getByRole('button', { name: 'show_more' }));

  await waitFor(() => {
    expect(searchForBitbucketCloudRepositories).toHaveBeenLastCalledWith(
      'conf-bitbucketcloud-2',
      '',
      REPOSITORY_PAGE_SIZE,
      2,
    );
  });

  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'show_more' })).not.toBeInTheDocument();
  });
});

describe('Bitbucket Cloud monorepo project navigation', () => {
  it('should be able to access monorepo setup page from Bitbucket Cloud project import page', async () => {
    const user = userEvent.setup();
    renderCreateProject();

    await user.click(await ui.monorepoSetupLink.find());

    expect(ui.monorepoTitle.get()).toBeInTheDocument();
  });

  it('should be able to go back to Bitbucket Cloud onboarding page from monorepo setup page', async () => {
    const user = userEvent.setup();
    renderCreateProject({ isMonorepo: true });

    await user.click(await ui.cancelButton.find());

    expect(ui.bitbucketCloudOnboardingTitle.get()).toBeInTheDocument();
  });
});

function renderCreateProject({
  isMonorepo = false,
}: {
  isMonorepo?: boolean;
} = {}) {
  let queryString = `mode=${CreateProjectModes.BitbucketCloud}`;
  if (isMonorepo) {
    queryString += '&mono=true';
  }

  return renderApp('projects/create', <CreateProjectPage />, {
    navigateTo: `projects/create?${queryString}`,
    featureList: [Feature.MonoRepositoryPullRequestDecoration],
  });
}
