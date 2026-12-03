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
import userEvent, { UserEvent } from '@testing-library/user-event';
import { uniq } from 'lodash';
import { byRole, byText } from '~shared/helpers/testSelector';
import { ComponentQualifier } from '~shared/types/component';
import AlmSettingsServiceMock from '~sq-server-commons/api/mocks/AlmSettingsServiceMock';
import ComputeEngineServiceMock from '~sq-server-commons/api/mocks/ComputeEngineServiceMock';
import DopTranslationServiceMock from '~sq-server-commons/api/mocks/DopTranslationServiceMock';
import GithubProvisioningServiceMock from '~sq-server-commons/api/mocks/GithubProvisioningServiceMock';
import GitlabProvisioningServiceMock from '~sq-server-commons/api/mocks/GitlabProvisioningServiceMock';
import PermissionsServiceMock from '~sq-server-commons/api/mocks/PermissionsServiceMock';
import { setDefaultPermissionTemplate } from '~sq-server-commons/api/permissions';
import { mockGitlabConfiguration } from '~sq-server-commons/helpers/mocks/alm-integrations';
import { mockGitHubConfiguration } from '~sq-server-commons/helpers/mocks/dop-translation';
import {
  mockPermissionGroup,
  mockPermissionUser,
} from '~sq-server-commons/helpers/mocks/permissions';
import { PERMISSIONS_ORDER_FOR_PROJECT_TEMPLATE } from '~sq-server-commons/helpers/permissions';
import { mockAppState } from '~sq-server-commons/helpers/testMocks';
import { renderAppWithAdminContext } from '~sq-server-commons/helpers/testReactTestingUtils';
import { Feature } from '~sq-server-commons/types/features';
import { Permissions } from '~sq-server-commons/types/permissions';
import { ProvisioningType } from '~sq-server-commons/types/provisioning';
import { PermissionGroup, PermissionUser } from '~sq-server-commons/types/types';
import routes from '../../routes';

const serviceMock = new PermissionsServiceMock();
const dopTranslationHandler = new DopTranslationServiceMock();
const githubHandler = new GithubProvisioningServiceMock(dopTranslationHandler);
const gitlabHandler = new GitlabProvisioningServiceMock();
const almHandler = new AlmSettingsServiceMock();
const computeEngineHandler = new ComputeEngineServiceMock();

beforeEach(() => {
  serviceMock.reset();
  serviceMock.updateDefaults();
  jest.mocked(setDefaultPermissionTemplate).mockClear();
  dopTranslationHandler.reset();
  githubHandler.reset();
  gitlabHandler.reset();
  almHandler.reset();
  computeEngineHandler.reset();
});

describe('rendering', () => {
  it('should render the list of templates and show correct tooltips', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    // Lists all templates.
    expect(await ui.templateLink('Permission Template 1').find()).toBeInTheDocument();
    expect(ui.templateLink('Permission Template 2').get()).toBeInTheDocument();

    // Shows warning for browse and code viewer permissions.
    await user.click(ui.getHeaderTooltipIconByIndex(0));
    expect(screen.getByText('projects_role.public_projects_warning')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(ui.getHeaderTooltipIconByIndex(1));
    expect(screen.getByText('projects_role.public_projects_warning')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    // Check summaries.
    const row1Cells = byRole('row', { name: /Permission Template 1/ })
      .byRole('cell')
      .getAll();

    PERMISSIONS_ORDER_FOR_PROJECT_TEMPLATE.forEach((permission, i) => {
      expect(getPermissionCellSummary(row1Cells.at(i + 1))).toMatchSnapshot(
        `Permission Template 1: ${permission}`,
      );
    });

    const row2Cells = byRole('row', { name: /Permission Template 2/ })
      .byRole('cell')
      .getAll();

    PERMISSIONS_ORDER_FOR_PROJECT_TEMPLATE.forEach((permission, i) => {
      expect(getPermissionCellSummary(row2Cells.at(i + 1))).toMatchSnapshot(
        `Permission Template 2: ${permission}`,
      );
    });

    // Check each permission tooltip independently (no loop, so failures don't mask each other).
    await ui.checkTooltip(user, 0, `projects_role.${Permissions.Browse}.desc`);
    await ui.checkTooltip(user, 1, `projects_role.${Permissions.CodeViewer}.desc`);
    await ui.checkTooltip(user, 2, `projects_role.${Permissions.IssueAdmin}.desc`);
    await ui.checkTooltip(user, 3, `projects_role.${Permissions.SecurityHotspotAdmin}.desc`);
    await ui.checkTooltip(user, 4, `projects_role.${Permissions.ArchitectureAdmin}.desc`);
    await ui.checkTooltip(user, 5, `projects_role.${Permissions.Admin}.desc`);
    await ui.checkTooltip(user, 6, 'projects_role.scan.desc');
  });

  it('should render the correct template', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    expect(ui.githubWarning.query()).not.toBeInTheDocument();
    await ui.openTemplateDetails('Permission Template 1');
    await ui.appLoaded();

    expect(ui.githubWarning.query()).not.toBeInTheDocument();

    expect(screen.getByText('This is permission template 1')).toBeInTheDocument();
  });

  it('should not show architectureadmin permission in template details when architecture feature is unavailable', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp(undefined, []);
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 1');
    await ui.appLoaded();

    expect(
      ui.permissionCheckbox('johndoe', Permissions.ArchitectureAdmin).query(),
    ).not.toBeInTheDocument();
  });
});

describe('CRUD', () => {
  it('should allow the creation of new templates', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.createNewTemplate('New Permission Template', 'New template description');
    await ui.appLoaded();

    expect(screen.getByRole('heading', { name: 'New Permission Template' })).toBeInTheDocument();
    expect(screen.getByText('New template description')).toBeInTheDocument();
  });

  it('should allow modals to be opened and closed, and prevent deleting default template', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    // Create modal open/close
    await ui.openCreateModal();
    await ui.closeModal();
    expect(ui.modal.query()).not.toBeInTheDocument();

    // Update modal open/close
    await ui.openUpdateModal('Permission Template 2');
    await ui.closeModal();
    expect(ui.modal.query()).not.toBeInTheDocument();

    // Delete modal open/close
    await ui.openDeleteModal('Permission Template 2');
    await ui.closeModal();
    expect(ui.modal.query()).not.toBeInTheDocument();

    // Default template should not have delete option
    await user.click(ui.cogMenuBtn('Permission Template 1').get());
    expect(ui.deleteBtn.query()).not.toBeInTheDocument();
  });

  it('should allow template update and delete from the list', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    // Update template from the list
    await ui.updateTemplate(
      'Permission Template 2',
      'Updated name',
      'Updated description',
      '/new pattern/',
    );
    expect(ui.templateLink('Updated name').get()).toBeInTheDocument();
    expect(screen.getByText('Updated description')).toBeInTheDocument();
    expect(screen.getByText('/new pattern/')).toBeInTheDocument();

    // Delete the updated template from the list
    await ui.deleteTemplate('Updated name');
    await ui.appLoaded();
    expect(ui.templateLink('Permission Template 1').get()).toBeInTheDocument();
    expect(ui.templateLink('Updated name').query()).not.toBeInTheDocument();
  });

  it('should allow template details to be updated from the template page directly', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 2');
    await ui.appLoaded();

    await ui.updateTemplate(
      'Permission Template 2',
      'Updated name',
      'Updated description',
      '/new pattern/',
    );

    expect(screen.getAllByText('Updated name')).toHaveLength(2); // Header & breadcrumb
    expect(screen.getByText('Updated description')).toBeInTheDocument();
    expect(screen.getByText('/new pattern/')).toBeInTheDocument();
  });

  it('should allow templates to be deleted from the template page directly', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 2');
    await ui.appLoaded();

    await ui.deleteTemplate('Permission Template 2');
    await ui.appLoaded();

    expect(ui.templateLink('Permission Template 1').get()).toBeInTheDocument();
    expect(ui.templateLink('Permission Template 2').query()).not.toBeInTheDocument();
  });
});

describe('filtering', () => {
  it('should allow to filter permission holders and by specific permission', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 1');
    await ui.appLoaded();

    // Filter by users/groups/all
    expect(screen.getByText('sonar-users')).toBeInTheDocument();
    expect(screen.getByText('johndoe')).toBeInTheDocument();

    await ui.showOnlyUsers();
    expect(screen.queryByText('sonar-users')).not.toBeInTheDocument();
    expect(screen.getByText('johndoe')).toBeInTheDocument();

    await ui.showOnlyGroups();
    expect(screen.getByText('sonar-users')).toBeInTheDocument();
    expect(screen.queryByText('johndoe')).not.toBeInTheDocument();

    await ui.showAll();
    expect(screen.getByText('sonar-users')).toBeInTheDocument();
    expect(screen.getByText('johndoe')).toBeInTheDocument();

    await ui.searchFor('sonar-adm');
    expect(screen.getByText('sonar-admins')).toBeInTheDocument();
    expect(screen.queryByText('sonar-users')).not.toBeInTheDocument();
    expect(screen.queryByText('johndoe')).not.toBeInTheDocument();

    await ui.clearSearch();
    expect(screen.getByText('sonar-users')).toBeInTheDocument();
    expect(screen.getByText('johndoe')).toBeInTheDocument();

    // Filter by specific permission
    expect(screen.getAllByRole('row')).toHaveLength(10);
    await ui.toggleFilterByPermission(Permissions.Admin);
    expect(screen.getAllByRole('row')).toHaveLength(3);
    await ui.toggleFilterByPermission(Permissions.Admin);
    expect(screen.getAllByRole('row')).toHaveLength(10);
  });
});

describe('assigning/revoking permissions', () => {
  it('should add and remove permissions to/from groups and users', async () => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 1');
    await ui.appLoaded();

    // Toggle group permission
    expect(ui.permissionCheckbox('sonar-users', Permissions.Admin).get()).not.toBeChecked();
    await ui.togglePermission('sonar-users', Permissions.Admin);
    await ui.appLoaded();
    expect(ui.permissionCheckbox('sonar-users', Permissions.Admin).get()).toBeChecked();
    await ui.togglePermission('sonar-users', Permissions.Admin);
    await ui.appLoaded();
    expect(ui.permissionCheckbox('sonar-users', Permissions.Admin).get()).not.toBeChecked();

    // Toggle user permission
    expect(ui.permissionCheckbox('johndoe', Permissions.Scan).get()).not.toBeChecked();
    await ui.togglePermission('johndoe', Permissions.Scan);
    await ui.appLoaded();
    expect(ui.permissionCheckbox('johndoe', Permissions.Scan).get()).toBeChecked();
    await ui.togglePermission('johndoe', Permissions.Scan);
    await ui.appLoaded();
    expect(ui.permissionCheckbox('johndoe', Permissions.Scan).get()).not.toBeChecked();
  });

  it('should handle errors correctly', async () => {
    serviceMock.setIsAllowedToChangePermissions(false);
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();

    await ui.openTemplateDetails('Permission Template 1');
    await ui.appLoaded();

    expect(ui.permissionCheckbox('johndoe', Permissions.Scan).get()).not.toBeChecked();
    await ui.togglePermission('johndoe', Permissions.Scan);
    await ui.appLoaded();
    expect(ui.permissionCheckbox('johndoe', Permissions.Scan).get()).not.toBeChecked();
  });
});

it('should correctly handle pagination', async () => {
  const groups: PermissionGroup[] = [];
  const users: PermissionUser[] = [];
  Array.from(Array(20).keys()).forEach((i) => {
    groups.push(mockPermissionGroup({ name: `Group ${i}` }));
    users.push(mockPermissionUser({ login: `user-${i}` }));
  });
  serviceMock.setGroups(groups);
  serviceMock.setUsers(users);

  const user = userEvent.setup();
  const ui = getPageObject(user);
  renderPermissionTemplatesApp();
  await ui.appLoaded();

  await ui.openTemplateDetails('Permission Template 1');
  await ui.appLoaded();

  expect(screen.getAllByRole('row')).toHaveLength(12);
  await ui.clickLoadMore();
  expect(screen.getAllByRole('row')).toHaveLength(22);
});

it.each([ComponentQualifier.Project, ComponentQualifier.Application, ComponentQualifier.Portfolio])(
  'should correctly be assignable by default to %s',
  async (qualifier) => {
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp(uniq([ComponentQualifier.Project, qualifier]));
    await ui.appLoaded();

    await ui.setTemplateAsDefaultFor('Permission Template 2', qualifier);

    const row1 = byRole('row', { name: /Permission Template 1/ });
    const row2 = byRole('row', { name: /Permission Template 2/ });
    const regex = new RegExp(`permission_template\\.default_for(.*)qualifiers.${qualifier}`);
    expect(row2.byText(regex).get()).toBeInTheDocument();
    expect(row1.byText(regex).query()).not.toBeInTheDocument();
  },
);

describe('setting empty templates as default', () => {
  const zeroCountPermissions = [{ key: Permissions.Browse, usersCount: 0, groupsCount: 0 }];

  it.each([
    { qualifier: ComponentQualifier.Project, permissions: zeroCountPermissions },
    { qualifier: ComponentQualifier.Application, permissions: zeroCountPermissions },
    { qualifier: ComponentQualifier.Portfolio, permissions: zeroCountPermissions },
    { qualifier: ComponentQualifier.Project, permissions: [] },
  ])(
    'should require confirmation for $qualifier with $permissions',
    async ({ qualifier, permissions }) => {
      const template = serviceMock.getTemplates()[1];
      template.permissions = permissions;
      const user = userEvent.setup();
      const ui = getPageObject(user);
      renderPermissionTemplatesApp(uniq([ComponentQualifier.Project, qualifier]));
      await ui.appLoaded();

      await ui.setTemplateAsDefaultFor(template.name, qualifier);

      const confirmation = await ui.defaultConfirmation.find();
      expect(confirmation).toHaveTextContent(
        `permission_templates.set_default_confirmation_description.${template.name}.qualifiers.${qualifier}`,
      );
      expect(setDefaultPermissionTemplate).not.toHaveBeenCalled();
      await user.click(ui.defaultConfirmation.byRole('button', { name: 'cancel' }).get());
      expect(ui.defaultConfirmation.query()).not.toBeInTheDocument();
      expect(setDefaultPermissionTemplate).not.toHaveBeenCalled();
      expect(template.defaultFor).not.toContain(qualifier);

      await ui.setTemplateAsDefaultFor(template.name, qualifier);
      await user.click(ui.confirmDefault.get());

      expect(setDefaultPermissionTemplate).toHaveBeenCalledTimes(1);
      expect(setDefaultPermissionTemplate).toHaveBeenCalledWith(template.id, qualifier);
      expect(
        await byRole('row', { name: /Permission Template 2/ })
          .byText(new RegExp(`permission_template\\.default_for(.*)qualifiers.${qualifier}`))
          .find(),
      ).toBeInTheDocument();
      expect(ui.defaultConfirmation.query()).not.toBeInTheDocument();
    },
  );

  it('should support dismissal and confirmation from template details', async () => {
    serviceMock.getTemplates()[1].permissions = [];
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();
    await ui.openTemplateDetails('Permission Template 2');
    await ui.appLoaded();

    await ui.setTemplateAsDefaultFor('Permission Template 2', ComponentQualifier.Project);
    expect(await ui.defaultConfirmation.find()).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(ui.defaultConfirmation.query()).not.toBeInTheDocument();
    expect(setDefaultPermissionTemplate).not.toHaveBeenCalled();

    await ui.setTemplateAsDefaultFor('Permission Template 2', ComponentQualifier.Project);
    await user.click(ui.confirmDefault.get());
    expect(
      await byText('permission_template.default_for.qualifiers.TRK').find(),
    ).toBeInTheDocument();
    expect(setDefaultPermissionTemplate).toHaveBeenCalledTimes(1);
    expect(setDefaultPermissionTemplate).toHaveBeenCalledWith(
      'template2',
      ComponentQualifier.Project,
    );
  });

  it('should prevent duplicate submissions, show an error, and permit retry after failure', async () => {
    serviceMock.getTemplates()[1].permissions = [];
    let failSubmission: () => void = jest.fn();
    jest.mocked(setDefaultPermissionTemplate).mockImplementationOnce(
      () =>
        new Promise<void>((_resolve, reject) => {
          failSubmission = () => {
            reject(new Error('Request failed'));
          };
        }),
    );
    const user = userEvent.setup();
    const ui = getPageObject(user);
    renderPermissionTemplatesApp();
    await ui.appLoaded();
    expect(await ui.templateLink('Permission Template 2').find()).toBeInTheDocument();
    await ui.setTemplateAsDefaultFor('Permission Template 2', ComponentQualifier.Project);
    await user.click(ui.confirmDefault.get());
    expect(ui.confirmDefault.get()).toBeDisabled();
    await user.keyboard('{Enter}');
    expect(setDefaultPermissionTemplate).toHaveBeenCalledTimes(1);

    failSubmission();
    expect(await byText('default_error_message').find()).toBeInTheDocument();
    expect(byText('default_error_message').getAll()).toHaveLength(1);
    await waitFor(() => {
      expect(ui.confirmDefault.get()).toBeEnabled();
    });
    expect(ui.defaultConfirmation.get()).toBeInTheDocument();
    await user.click(ui.confirmDefault.get());
    expect(
      await byRole('row', { name: /Permission Template 2/ })
        .byText('permission_template.default_for.qualifiers.TRK')
        .find(),
    ).toBeInTheDocument();
    expect(setDefaultPermissionTemplate).toHaveBeenCalledTimes(2);
  });

  it.each(['usersCount', 'groupsCount'] as const)(
    'should immediately apply templates with a positive %s',
    async (count) => {
      const template = serviceMock.getTemplates()[1];
      template.permissions = [
        { key: Permissions.Browse, usersCount: 0, groupsCount: 0, [count]: 1 },
      ];
      const user = userEvent.setup();
      const ui = getPageObject(user);
      renderPermissionTemplatesApp();
      await ui.appLoaded();
      await ui.setTemplateAsDefaultFor(template.name, ComponentQualifier.Project);
      expect(
        await byRole('row', { name: /Permission Template 2/ })
          .byText('permission_template.default_for.qualifiers.TRK')
          .find(),
      ).toBeInTheDocument();
      expect(ui.defaultConfirmation.query()).not.toBeInTheDocument();
    },
  );
});

it('should show github warning', async () => {
  const user = userEvent.setup();
  const ui = getPageObject(user);
  dopTranslationHandler.gitHubConfigurations.push(
    mockGitHubConfiguration({ provisioningType: ProvisioningType.auto }),
  );
  renderPermissionTemplatesApp(undefined, [Feature.GithubProvisioning]);

  expect(await ui.githubWarning.find()).toBeInTheDocument();
  await ui.openTemplateDetails('Permission Template 1');

  expect(await ui.githubWarning.find()).toBeInTheDocument();
});

it('should show gitlab warning', async () => {
  const user = userEvent.setup();
  const ui = getPageObject(user);

  gitlabHandler.setGitlabConfigurations([
    mockGitlabConfiguration({ id: '1', enabled: true, provisioningType: ProvisioningType.auto }),
  ]);
  renderPermissionTemplatesApp(undefined, [Feature.GitlabProvisioning]);

  expect(await ui.gitlabWarning.find()).toBeInTheDocument();
  await ui.openTemplateDetails('Permission Template 1');

  expect(await ui.gitlabWarning.find()).toBeInTheDocument();
});

function getPageObject(user: UserEvent) {
  const ui = {
    loading: byText('loading'),
    pageTitle: byRole('heading', {
      name: /permission_templates.page/,
    }),
    templateLink: (name: string) => byRole('link', { name }),
    permissionCheckbox: (target: string, permission: Permissions) =>
      byRole('checkbox', {
        name: `permission.assign_x_to_y.projects_role.${permission}.${target}`,
      }),
    tableHeaderFilter: byRole('combobox', { name: 'permissions.filter.label' }),
    onlyUsersBtn: byRole('radio', { name: 'users.page' }),
    onlyGroupsBtn: byRole('radio', { name: 'user_groups.page' }),
    githubWarning: byText('permission_templates.provisioning_warning.alm.github'),
    gitlabWarning: byText('permission_templates.provisioning_warning.alm.gitlab'),
    showAllBtn: byRole('radio', { name: 'all' }),
    searchInput: byRole('searchbox', {
      name: 'search.search_for_users_or_groups search_input.minimum_characters.3',
    }),
    loadMoreBtn: byRole('button', { name: 'show_more' }),
    createNewTemplateBtn: byRole('button', { name: 'create' }),
    modal: byRole('dialog'),
    defaultConfirmation: byRole('alertdialog', {
      name: 'permission_templates.set_default_confirmation_title',
    }),
    confirmDefault: byRole('alertdialog').byRole('button', {
      name: /permission_templates\.set_default$/,
    }),
    cogMenuBtn: (name: string) =>
      byRole('button', { name: `permission_templates.show_actions_for_x.${name}` }),
    deleteBtn: byRole('menuitem', { name: 'delete' }),
    updateDetailsBtn: byRole('menuitem', { name: 'update_details' }),
    setDefaultBtn: (qualifier: ComponentQualifier) =>
      byRole('menuitem', {
        name:
          qualifier === ComponentQualifier.Project
            ? 'permission_templates.set_default'
            : `permission_templates.set_default_for qualifiers.${qualifier}`,
      }),
  };

  return {
    ...ui,
    async appLoaded() {
      await waitFor(() => {
        expect(ui.loading.query()).not.toBeInTheDocument();
      });
    },
    async openTemplateDetails(name: string) {
      await user.click(await ui.templateLink(name).find());
    },
    async toggleFilterByPermission(permission: Permissions) {
      await user.click(ui.tableHeaderFilter.get());
      await user.click(byRole('option', { name: `projects_role.${permission}` }).get());
    },
    async showOnlyUsers() {
      await user.click(ui.onlyUsersBtn.get());
    },
    async showOnlyGroups() {
      await user.click(ui.onlyGroupsBtn.get());
    },
    async showAll() {
      await user.click(ui.showAllBtn.get());
    },
    async searchFor(name: string) {
      await user.type(ui.searchInput.get(), name);
    },
    async clearSearch() {
      await user.clear(ui.searchInput.get());
    },
    async clickLoadMore() {
      await user.click(ui.loadMoreBtn.get());
    },
    async togglePermission(target: string, permission: Permissions) {
      await user.click(ui.permissionCheckbox(target, permission).get());
    },
    async openCreateModal() {
      await user.click(await ui.createNewTemplateBtn.find());
    },
    async createNewTemplate(name: string, description: string, pattern?: string) {
      await user.click(await ui.createNewTemplateBtn.find());
      await user.type(ui.modal.byRole('textbox', { name: /name/ }).get(), name);
      await user.type(ui.modal.byRole('textbox', { name: 'description' }).get(), description);

      if (pattern) {
        await user.type(
          ui.modal.byRole('textbox', { name: 'permission_template.key_pattern' }).get(),
          pattern,
        );
      }

      await user.click(ui.modal.byRole('button', { name: 'create' }).get());
    },
    async openDeleteModal(name: string) {
      await user.click(ui.cogMenuBtn(name).get());
      await user.click(ui.deleteBtn.get());
    },
    async deleteTemplate(name: string) {
      await user.click(ui.cogMenuBtn(name).get());
      await user.click(ui.deleteBtn.get());
      await user.click(ui.modal.byRole('button', { name: 'delete' }).get());
    },
    async openUpdateModal(name: string) {
      await user.click(ui.cogMenuBtn(name).get());
      await user.click(ui.updateDetailsBtn.get());
    },
    async updateTemplate(
      name: string,
      newName: string,
      newDescription: string,
      newPattern: string,
    ) {
      await user.click(ui.cogMenuBtn(name).get());
      await user.click(ui.updateDetailsBtn.get());

      const nameInput = ui.modal.byRole('textbox', { name: /name/ }).get();
      const descriptionInput = ui.modal.byRole('textbox', { name: 'description' }).get();

      const patternInput = ui.modal
        .byRole('textbox', { name: 'permission_template.key_pattern' })
        .get();

      await user.clear(nameInput);
      await user.type(nameInput, newName);
      await user.clear(descriptionInput);
      await user.type(descriptionInput, newDescription);
      await user.clear(patternInput);
      await user.type(patternInput, newPattern);

      await user.click(ui.modal.byRole('button', { name: 'update_verb' }).get());
    },
    async closeModal() {
      await user.click(ui.modal.byRole('button', { name: 'cancel' }).get());
    },
    async setTemplateAsDefaultFor(name: string, qualifier: ComponentQualifier) {
      await user.click(ui.cogMenuBtn(name).get());
      await user.click(ui.setDefaultBtn(qualifier).get());
    },
    async checkTooltip(userEvent: UserEvent, columnIndex: number, expectedText: string) {
      await userEvent.click(this.getHeaderTooltipIconByIndex(columnIndex));
      const dialog = await screen.findByRole('dialog');
      await waitFor(() => {
        expect(dialog).toHaveTextContent(expectedText);
      });
      await userEvent.keyboard('{Escape}');
    },
    getHeaderTooltipIconByIndex(i: number) {
      const toggleTips = byRole('columnheader')
        .byRole('button', { name: 'toggletip.help' })
        .getAll();
      return toggleTips[i];
    },
  };
}

function renderPermissionTemplatesApp(
  qualifiers = [ComponentQualifier.Project],
  featureList: Feature[] = [Feature.Architecture],
) {
  renderAppWithAdminContext('admin/permission_templates', routes, {
    appState: mockAppState({ qualifiers }),
    featureList,
  });
}

function getPermissionCellSummary(cell: HTMLElement | undefined) {
  return cell?.textContent?.replace(/\uE88E/g, '').trim();
}
