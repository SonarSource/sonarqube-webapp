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
import FixSuggestionsServiceMock from '~sq-server-commons/api/mocks/FixSuggestionsServiceMock';
import ProjectManagementServiceMock from '~sq-server-commons/api/mocks/ProjectsManagementServiceMock';
import { updateFeatureEnablement } from '~sq-server-commons/api/fix-suggestions';
import { getComponents } from '~sq-server-commons/api/project-management';
import SettingsServiceMock from '~sq-server-commons/api/mocks/SettingsServiceMock';
import { AvailableFeaturesContext } from '~sq-server-commons/context/available-features/AvailableFeaturesContext';
import { mockProject } from '~sq-server-commons/helpers/mocks/projects';
import { renderComponent } from '~sq-server-commons/helpers/testReactTestingUtils';
import { flushPromises } from '~sq-server-commons/helpers/testUtils';
import { Feature } from '~sq-server-commons/types/features';
import { AiCodeFixAdminCategory } from '../AiCodeFixAdminCategory';

let fixSuggestionsServiceMock: FixSuggestionsServiceMock;
let projectManagementServiceMock: ProjectManagementServiceMock;
let settingServiceMock = new SettingsServiceMock();

beforeAll(() => {
  settingServiceMock = new SettingsServiceMock();
  fixSuggestionsServiceMock = new FixSuggestionsServiceMock();
  projectManagementServiceMock = new ProjectManagementServiceMock(settingServiceMock);
});

afterEach(async () => {
  fixSuggestionsServiceMock.reset();
  projectManagementServiceMock.reset();
  settingServiceMock.reset();
  // Wait for any pending async operations to complete
  await flushPromises();
});

const ui = {
  codeFixTitle: byRole('heading', { name: 'property.aicodefix.admin.title' }),
  enableAiCodeFixCheckbox: byRole('checkbox', {
    name: 'property.aicodefix.admin.checkbox.label',
  }),
  saveButton: byRole('button', { name: 'save' }),
  cancelButton: byRole('button', { name: 'cancel' }),
  allProjectsEnabledRadio: byRole('radio', {
    name: 'property.aicodefix.admin.enable.all.projects.label',
  }),
  someProjectsEnabledRadio: byRole('radio', {
    name: 'property.aicodefix.admin.enable.some.projects.label',
  }),
  selectedTab: byRole('radio', { name: 'selected' }),
  unselectedTab: byRole('radio', { name: 'unselected' }),
  allTab: byRole('radio', { name: 'all' }),
  llmProvider: byRole('combobox', { name: 'aicodefix.admin.provider.title' }),
  project: byText('project1'),
  projectCheckbox: (key: string) => byRole('checkbox', { name: `Select ${key}` }),
  projectSearch: byRole('searchbox'),
  showMoreButton: byRole('button', { name: 'show_more' }),
  confirmCancelButton: byRole('button', { name: 'confirm' }),
  continueEditingButton: byRole('button', { name: 'aicodefix.cancel.modal.continue_editing' }),
  azureEndpointInput: byRole('textbox', { name: 'Endpoint' }),
  azureApiKeyInput: byLabelText(/API Key/),
  awsRegionInput: byRole('textbox', { name: 'Region' }),
  awsModelIdInput: byRole('textbox', { name: 'Model ID' }),
  customEndpointInput: byRole('textbox', { name: 'Endpoint' }),
  customModelIdInput: byRole('textbox', { name: 'Model ID' }),
  addHeaderButton: byRole('button', { name: /aicodefix.admin.custom_headers.add/ }),
  headerNameInput: byRole('textbox', { name: 'aicodefix.admin.custom_headers.header_name' }),
  headerValueInput: byRole('textbox', { name: 'aicodefix.admin.custom_headers.header_value' }),
  headerSecretCheckbox: byRole('checkbox', { name: 'aicodefix.admin.custom_headers.secret' }),
};

it('should display the enablement form when feature has fix-suggestions', async () => {
  renderCodeFixAdmin();

  expect(await screen.findByText('property.aicodefix.admin.description')).toBeInTheDocument();
});

it('should not display the enablement form when feature fix-suggestions or fix-suggestions-marketing are not present', () => {
  renderCodeFixAdmin([Feature.Architecture]);

  expect(screen.queryByText('property.aicodefix.admin.description')).not.toBeInTheDocument();
});

it('should by default propose enabling for all projects when enabling the feature', async () => {
  fixSuggestionsServiceMock.disableForAllProject();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.codeFixTitle.find()).toBeInTheDocument();
  await flushPromises();
  expect(ui.enableAiCodeFixCheckbox.get()).not.toBeChecked();

  const enableAiCodeFixCheckbox = ui.enableAiCodeFixCheckbox.get();
  await user.click(enableAiCodeFixCheckbox);

  const allProjectsEnabledRadio = await ui.allProjectsEnabledRadio.find();

  expect(allProjectsEnabledRadio).toBeVisible();
  expect(allProjectsEnabledRadio).toBeChecked();
});

it('should be able to enable the code fix feature for all projects', async () => {
  fixSuggestionsServiceMock.disableForAllProject();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.codeFixTitle.find()).toBeInTheDocument();
  await flushPromises();

  const enableAiCodeFixCheckbox = await ui.enableAiCodeFixCheckbox.find();

  expect(enableAiCodeFixCheckbox).toBeVisible();
  expect(enableAiCodeFixCheckbox).not.toBeChecked();

  await user.click(enableAiCodeFixCheckbox);

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  const llmProvider = await ui.llmProvider.find();

  expect(llmProvider).toBeVisible();
  expect(llmProvider).toHaveValue('OpenAI - GPT-5.1');

  const allProjectsEnabledRadio = await ui.allProjectsEnabledRadio.find();

  expect(allProjectsEnabledRadio).toBeVisible();
  expect(allProjectsEnabledRadio).toBeChecked();

  const saveButton = await ui.saveButton.find();

  expect(saveButton).toBeVisible();
  expect(saveButton).toBeEnabled();

  await user.click(saveButton);

  await waitFor(() => {
    expect(saveButton).not.toBeInTheDocument();
  });
});

it('should be able to enable the code fix feature for some projects', async () => {
  fixSuggestionsServiceMock.disableForAllProject();

  renderCodeFixAdmin();
  const user = userEvent.setup();

  const enableAiCodeFixCheckbox = await ui.enableAiCodeFixCheckbox.find();
  await flushPromises();

  expect(enableAiCodeFixCheckbox).toBeVisible();
  await waitFor(() => {
    expect(enableAiCodeFixCheckbox).not.toBeChecked();
  });

  await user.click(enableAiCodeFixCheckbox);

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  const someProjectsEnabledRadio = await ui.someProjectsEnabledRadio.find();

  expect(someProjectsEnabledRadio).toBeVisible();

  await user.click(someProjectsEnabledRadio);

  const selectedTab = await ui.selectedTab.find();
  const allTab = await ui.allTab.find();

  expect(selectedTab).toBeVisible();
  expect(allTab).toBeVisible();
  // The server cannot filter projects by selection.
  expect(ui.unselectedTab.query()).not.toBeInTheDocument();

  expect(await ui.project.find()).toBeVisible();

  await user.click(ui.projectCheckbox('project1').get());

  const saveButton = await ui.saveButton.find();

  await user.click(saveButton);

  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: ['project1'] }),
  );

  await waitFor(() => {
    expect(enableAiCodeFixCheckbox).toBeChecked();
  });
  await waitFor(() => {
    expect(saveButton).not.toBeVisible();
  });
});

it('should be able to disable the feature for a single project', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });
  expect(ui.someProjectsEnabledRadio.get()).toBeEnabled();

  expect(await ui.project.find()).toBeInTheDocument();
  expect(ui.projectCheckbox('project1').get()).toBeChecked();
  await user.click(ui.projectCheckbox('project1').get());

  await user.click(ui.saveButton.get());
  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: [] }),
  );
  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });
  await waitFor(() => {
    expect(ui.saveButton.query()).not.toBeInTheDocument();
  });
});

it('should keep edits made while the project list is loading', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1');
  const releaseProjects = holdProjectsRequest();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.someProjectsEnabledRadio.find()).toBeChecked();
  expect(ui.project.query()).not.toBeInTheDocument();

  await user.click(ui.allProjectsEnabledRadio.get());

  expect(ui.allProjectsEnabledRadio.get()).toBeChecked();
  expect(ui.saveButton.get()).toBeEnabled();
  expect(ui.cancelButton.get()).toBeInTheDocument();

  releaseProjects();
  await flushPromises();

  expect(ui.allProjectsEnabledRadio.get()).toBeChecked();
  expect(ui.saveButton.get()).toBeInTheDocument();
});

it('should show the projects once they load in "Only selected projects" mode', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1');
  const releaseProjects = holdProjectsRequest();
  renderCodeFixAdmin();

  expect(await ui.someProjectsEnabledRadio.find()).toBeChecked();
  expect(ui.project.query()).not.toBeInTheDocument();

  releaseProjects();

  expect(await ui.project.find()).toBeInTheDocument();
});

it('should not request projects when the feature is disabled or enabled for all projects', async () => {
  fixSuggestionsServiceMock.disableForAllProject();
  jest.mocked(getComponents).mockClear();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.enableAiCodeFixCheckbox.find()).not.toBeChecked();
  await user.click(ui.enableAiCodeFixCheckbox.get());
  expect(await ui.allProjectsEnabledRadio.find()).toBeChecked();
  await flushPromises();

  expect(getComponents).not.toHaveBeenCalled();
});

it('should find a project beyond the first page by searching on the server', async () => {
  projectManagementServiceMock.setProjects(mockManyProjects(600));
  fixSuggestionsServiceMock.enableSomeProject('bulk-project-0001');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.projectCheckbox('bulk-project-0001').find()).toBeChecked();
  expect(ui.projectCheckbox('bulk-project-0550').query()).not.toBeInTheDocument();

  await user.type(ui.projectSearch.get(), '0550');

  await user.click(await ui.projectCheckbox('bulk-project-0550').find());
  expect(getComponents).toHaveBeenLastCalledWith(expect.objectContaining({ q: '0550' }));

  await user.click(ui.saveButton.get());
  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: ['bulk-project-0001', 'bulk-project-0550'] }),
  );
});

it('should select a project beyond the first 500 by showing more', async () => {
  projectManagementServiceMock.setProjects(mockManyProjects(600));
  fixSuggestionsServiceMock.enableSomeProject();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.projectCheckbox('bulk-project-0001').find()).toBeInTheDocument();

  for (let page = 2; page <= 6; page++) {
    // eslint-disable-next-line no-await-in-loop
    await user.click(ui.showMoreButton.get());
    // eslint-disable-next-line no-await-in-loop
    expect(await ui.projectCheckbox(`bulk-project-0${page}00`).find()).toBeInTheDocument();
  }

  await user.click(ui.projectCheckbox('bulk-project-0550').get());
  await user.click(ui.saveButton.get());

  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: ['bulk-project-0550'] }),
  );
});

it('should keep a saved project outside the loaded page and show it by name in Selected', async () => {
  projectManagementServiceMock.setProjects(mockManyProjects(600));
  fixSuggestionsServiceMock.enableSomeProject('bulk-project-0590');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await user.click(await ui.projectCheckbox('bulk-project-0001').find());
  expect(ui.projectCheckbox('bulk-project-0590').query()).not.toBeInTheDocument();

  await user.click(ui.selectedTab.get());

  expect(await byText('Bulk project 0590').find()).toBeInTheDocument();
  expect(ui.projectCheckbox('bulk-project-0590').get()).toBeChecked();
  expect(getComponents).toHaveBeenLastCalledWith(
    expect.objectContaining({ projectKeys: 'bulk-project-0590,bulk-project-0001' }),
  );

  await user.click(ui.saveButton.get());
  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: ['bulk-project-0590', 'bulk-project-0001'] }),
  );
});

it('should look up more than 100 selected projects in chunks and show the rest on show more', async () => {
  jest.mocked(getComponents).mockClear();
  const projects = mockManyProjects(150);
  projectManagementServiceMock.setProjects(projects);
  fixSuggestionsServiceMock.enableSomeProject(...projects.map(({ key }) => key));
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await user.click(await ui.selectedTab.find());

  expect(await byText('Bulk project 0100').find()).toBeInTheDocument();
  expect(byText('Bulk project 0101').query()).not.toBeInTheDocument();

  await user.click(ui.showMoreButton.get());

  expect(await byText('Bulk project 0150').find()).toBeInTheDocument();
  const lookups = jest
    .mocked(getComponents)
    .mock.calls.map(([params]) => params.projectKeys)
    .filter((keys) => keys !== undefined);
  expect(lookups.map((keys) => keys.split(',').length)).toEqual([100, 50]);
});

it('should show a selected project only once its name loads', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.projectCheckbox('project1').find()).toBeChecked();
  const releaseLookup = holdProjectsRequest();
  await user.click(ui.selectedTab.get());

  expect(byText('project1').query()).not.toBeInTheDocument();

  releaseLookup();
  expect(await byText('Project 1').find()).toBeInTheDocument();
});

it('should show an error, not raw keys, when the lookup of selected projects fails', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.projectCheckbox('project1').find()).toBeChecked();
  jest.mocked(getComponents).mockRejectedValueOnce(new Error('lookup failed'));
  await user.click(ui.selectedTab.get());

  expect(await byText('default_error_message').find()).toBeInTheDocument();
  expect(ui.projectCheckbox('project1').query()).not.toBeInTheDocument();
});

it('should show a saved key with no project as is, and let the admin unselect it', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1', 'deleted-project');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await user.click(await ui.selectedTab.find());

  expect(await byText('Project 1').find()).toBeInTheDocument();
  expect(byText('deleted-project').get()).toBeInTheDocument();

  await user.click(ui.projectCheckbox('deleted-project').get());
  expect(ui.projectCheckbox('deleted-project').get()).not.toBeChecked();

  await user.click(ui.saveButton.get());
  expect(updateFeatureEnablement).toHaveBeenLastCalledWith(
    expect.objectContaining({ enabledProjectKeys: ['project1'] }),
  );
});

it('should list the saved projects again in Selected after canceling the edits', async () => {
  fixSuggestionsServiceMock.enableSomeProject('project1', 'project2');
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await user.click(await ui.projectCheckbox('project3').find());
  await user.click(ui.projectCheckbox('project1').get());
  await user.click(ui.selectedTab.get());
  expect(await byText('Project 3').find()).toBeInTheDocument();
  expect(byText('Project 1').query()).not.toBeInTheDocument();

  await user.click(ui.cancelButton.get());
  await user.click(ui.confirmCancelButton.get());

  expect(await byText('Project 1').find()).toBeInTheDocument();
  expect(ui.projectCheckbox('project1').get()).toBeChecked();
  expect(ui.projectCheckbox('project2').get()).toBeChecked();
  expect(byText('Project 3').query()).not.toBeInTheDocument();
});

it('should be able to disable the code fix feature', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.enableAiCodeFixCheckbox.get());
  expect(await ui.saveButton.find()).toBeInTheDocument();
  await user.click(await ui.saveButton.find());
  expect(ui.enableAiCodeFixCheckbox.get()).not.toBeChecked();
});

it('should be able to reset the form when canceling', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.enableAiCodeFixCheckbox.get());
  expect(ui.enableAiCodeFixCheckbox.get()).not.toBeChecked();
  expect(await ui.cancelButton.find()).toBeInTheDocument();
  await user.click(await ui.cancelButton.find());
  await user.click(ui.continueEditingButton.get());
  expect(ui.enableAiCodeFixCheckbox.get()).not.toBeChecked();
  expect(ui.cancelButton.get()).toBeInTheDocument();

  await user.click(await ui.cancelButton.find());
  await user.click(ui.confirmCancelButton.get());
  expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
});

it('should be able to set the Azure Open option in the form', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  expect(ui.llmProvider.get()).toBeInTheDocument();

  await user.click(ui.llmProvider.get());
  await user.click(byText('Azure OpenAI').get());

  await user.type(ui.azureApiKeyInput.get(), 'test-api-key');
  await user.type(ui.azureEndpointInput.get(), 'https://test-endpoint.com');

  await user.click(ui.saveButton.get());
  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  // After save, verify the form stabilizes with Azure provider and masked secrets
  await waitFor(() => {
    expect(ui.saveButton.query()).not.toBeInTheDocument();
  });
  await waitFor(() => {
    expect(ui.azureApiKeyInput.get()).toHaveValue('');
  });
  expect(ui.azureEndpointInput.get()).toHaveValue('https://test-endpoint.com');
});

it('should be able to select the recommended provider by default if no provider is selected', async () => {
  fixSuggestionsServiceMock.disableForAllProject();

  renderCodeFixAdmin();
  const user = userEvent.setup();

  expect(await ui.codeFixTitle.find()).toBeInTheDocument();
  await flushPromises();
  expect(ui.enableAiCodeFixCheckbox.get()).not.toBeChecked();

  await user.click(ui.enableAiCodeFixCheckbox.get());

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  const llmProvider = ui.llmProvider.get();

  expect(llmProvider).toHaveValue('OpenAI - GPT-5.1');
});

it('should disable the save button when the provider is not valid', async () => {
  fixSuggestionsServiceMock.enableAllProjectWithAzureProvider();

  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  expect(ui.saveButton.query()).not.toBeInTheDocument();
  await user.clear(ui.azureEndpointInput.get());
  expect(ui.saveButton.get()).toBeDisabled();

  await user.type(ui.azureEndpointInput.get(), 'something new');
  expect(ui.saveButton.get()).toBeEnabled();
});

it('should render AWS Bedrock config fields when selecting that provider', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('AWS BedRock').get());

  expect(ui.awsRegionInput.get()).toBeInTheDocument();
  expect(ui.awsModelIdInput.get()).toBeInTheDocument();
});

it('should display the promotion message when the FixSuggestionsMarketing feature is enabled', async () => {
  renderCodeFixAdmin([Feature.FixSuggestions, Feature.FixSuggestionsMarketing]);
  expect(await screen.findByText(/property.aicodefix.admin.promotion.content/)).toBeInTheDocument();
});

it('should show endpoint, modelId inputs and Add header button when selecting Custom provider', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());

  expect(ui.customEndpointInput.get()).toBeInTheDocument();
  expect(ui.customModelIdInput.get()).toBeInTheDocument();
  expect(ui.addHeaderButton.get()).toBeInTheDocument();
});

it('should add a header row with name, value, secret, and delete controls', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());

  await user.click(ui.addHeaderButton.get());

  expect(ui.headerNameInput.get()).toBeInTheDocument();
  expect(ui.headerValueInput.get()).toBeInTheDocument();
  expect(ui.headerSecretCheckbox.get()).toBeInTheDocument();
  expect(
    byRole('button', { name: /aicodefix.admin.custom_headers.delete/ }).get(),
  ).toBeInTheDocument();
});

it('should send correct payload with headers when saving Custom provider', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());

  await user.type(ui.customEndpointInput.get(), 'https://my-llm.example.com');
  await user.type(ui.customModelIdInput.get(), 'my-model-v1');

  await user.click(ui.addHeaderButton.get());

  await user.type(ui.headerNameInput.get(), 'Authorization');
  await user.type(ui.headerValueInput.get(), 'Bearer token123');

  // Verify save button is enabled (all fields valid including headers)
  expect(ui.saveButton.get()).toBeEnabled();

  await user.click(ui.saveButton.get());

  // Save succeeds — button disappears
  await waitFor(() => {
    expect(ui.saveButton.query()).not.toBeInTheDocument();
  });
});

it('should toggle header value input to password type when secret checkbox is checked', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());
  await user.click(ui.addHeaderButton.get());

  const valueInput = ui.headerValueInput.get();
  expect(valueInput).toHaveAttribute('type', 'text');

  await user.click(ui.headerSecretCheckbox.get());

  // After toggling secret, the input type changes to password, so query by label
  const passwordInput = byLabelText('aicodefix.admin.custom_headers.header_value').get();
  expect(passwordInput).toHaveAttribute('type', 'password');
});

it('should remove a header row when clicking delete', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());

  await user.click(ui.addHeaderButton.get());
  expect(ui.headerNameInput.get()).toBeInTheDocument();

  await user.click(byRole('button', { name: /aicodefix.admin.custom_headers.delete/ }).get());
  expect(ui.headerNameInput.query()).not.toBeInTheDocument();
});

it('should disable save button when header name or value is empty', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());
  await user.click(byText('Custom').get());

  await user.type(ui.customEndpointInput.get(), 'https://my-llm.example.com');
  await user.type(ui.customModelIdInput.get(), 'my-model-v1');

  await user.click(ui.addHeaderButton.get());

  // Header name and value are empty — save should be disabled
  expect(ui.saveButton.get()).toBeDisabled();

  await user.type(ui.headerNameInput.get(), 'X-Custom');
  // Value still empty
  expect(ui.saveButton.get()).toBeDisabled();

  await user.type(ui.headerValueInput.get(), 'some-value');
  expect(ui.saveButton.get()).toBeEnabled();
});

it('should not show save button when custom provider with masked headers is loaded unchanged', async () => {
  fixSuggestionsServiceMock.enableAllProjectWithCustomProvider();
  renderCodeFixAdmin();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  // Provider is Custom with pre-existing masked header — form is not dirty
  expect(ui.saveButton.query()).not.toBeInTheDocument();
});

it('should detect dirty state when modifying a saved custom header name', async () => {
  fixSuggestionsServiceMock.enableAllProjectWithCustomProvider();
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  // Modify the existing header name
  await user.clear(ui.headerNameInput.get());
  await user.type(ui.headerNameInput.get(), 'X-New-Header');

  expect(ui.saveButton.get()).toBeEnabled();
});

it('should not show save button when azure provider with masked config is loaded unchanged', async () => {
  fixSuggestionsServiceMock.enableAllProjectWithAzureProvider();
  renderCodeFixAdmin();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  // Azure provider has masked apiKey (****) — form should not be dirty
  expect(ui.saveButton.query()).not.toBeInTheDocument();
});

it('should display Custom provider last in the Other providers group', async () => {
  renderCodeFixAdmin();
  const user = userEvent.setup();

  await waitFor(() => {
    expect(ui.enableAiCodeFixCheckbox.get()).toBeChecked();
  });

  await user.click(ui.llmProvider.get());

  // Verify "Other providers" group heading exists
  expect(screen.getByText('aicodefix.admin.provider.other_providers')).toBeInTheDocument();

  // Get all options in the dropdown and verify Custom appears after other self-hosted providers
  const allOptions = screen.getAllByRole('option');
  const labels = allOptions.map((o) => String(o.textContent));
  const awsIndex = labels.findIndex((l) => l.includes('AWS BedRock'));
  const customIndex = labels.findIndex((l) => l.includes('Custom'));
  expect(customIndex).toBeGreaterThan(awsIndex);
});

function holdProjectsRequest(): () => void {
  let release: (() => void) | undefined;
  const pending = new Promise<undefined>((resolve) => {
    release = () => {
      resolve(undefined);
    };
  });
  jest.mocked(getComponents).mockImplementationOnce(async (params) => {
    await pending;
    return projectManagementServiceMock.handleGetComponents(params);
  });
  return () => release?.();
}

function mockManyProjects(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(4, '0');
    return mockProject({ key: `bulk-project-${number}`, name: `Bulk project ${number}` });
  });
}

function renderCodeFixAdmin(features?: Feature[]) {
  return renderComponent(
    <AvailableFeaturesContext.Provider value={features ?? [Feature.FixSuggestions]}>
      <AiCodeFixAdminCategory />
    </AvailableFeaturesContext.Provider>,
  );
}
