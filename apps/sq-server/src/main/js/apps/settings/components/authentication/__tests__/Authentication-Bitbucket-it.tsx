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
import { byRole, byTestId, byText } from '~shared/helpers/testSelector';
import SettingsServiceMock from '~sq-server-commons/api/mocks/SettingsServiceMock';
import { AvailableFeaturesContext } from '~sq-server-commons/context/available-features/AvailableFeaturesContext';
import { definitions } from '~sq-server-commons/helpers/mocks/definitions-list';
import { renderComponent } from '~sq-server-commons/helpers/testReactTestingUtils';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { Feature } from '~sq-server-commons/types/features';
import Authentication from '../Authentication';

let settingsHandler: SettingsServiceMock;

beforeEach(() => {
  settingsHandler = new SettingsServiceMock();
  settingsHandler.setDefinitions(definitions);
});

afterEach(() => {
  settingsHandler.reset();
});

const enabledDefinition = byTestId('sonar.auth.bitbucket.enabled');
const consumerKeyDefinition = byTestId('sonar.auth.bitbucket.clientId.secured');
const consumerSecretDefinition = byTestId('sonar.auth.bitbucket.clientSecret.secured');
const allowUsersToSignUpDefinition = byTestId('sonar.auth.bitbucket.allowUsersToSignUp');
const workspacesDefinition = byTestId('sonar.auth.bitbucket.workspaces');

const ui = {
  save: byRole('button', { name: /save/ }),
  cancel: byRole('button', { name: /cancel/ }),
  reset: byRole('button', { name: /settings.definition.reset/ }),
  confirmReset: byRole('dialog').byRole('button', { name: 'reset_verb' }),
  change: byRole('button', { name: 'change_verb' }),
  enabledDefinition,
  enabled: enabledDefinition.byRole('switch'),
  consumerKeyDefinition,
  consumerKey: consumerKeyDefinition.byRole('textbox'),
  consumerSecretDefinition,
  consumerSecret: consumerSecretDefinition.byRole('textbox'),
  allowUsersToSignUpDefinition,
  allowUsersToSignUp: allowUsersToSignUpDefinition.byRole('switch'),
  workspacesDefinition,
  workspaces: workspacesDefinition.byRole('textbox'),
  workspacesDelete: workspacesDefinition.byRole('button', {
    name: /settings.definition.delete_value/,
  }),
  insecureWarning: byText(/settings.authentication.gitlab.configuration.insecure/),
  invalidWorkspaceError: byText(/settings.state.bitbucket_workspace_not_valid/),
  displayNameDeprecatedWarning: byText(
    /settings.authentication.bitbucket.workspaces.display_name.deprecated/,
  ),
};

it('should show warning if sign up is enabled and there are no workspaces', async () => {
  renderAuthentication();
  const user = userEvent.setup();

  expect(await ui.allowUsersToSignUpDefinition.find()).toBeInTheDocument();
  expect(ui.allowUsersToSignUp.get()).toBeChecked();
  expect(ui.workspaces.get()).toHaveValue('');
  expect(ui.insecureWarning.get()).toBeInTheDocument();

  await user.click(ui.allowUsersToSignUp.get());
  await user.click(ui.allowUsersToSignUpDefinition.by(ui.save).get());
  expect(ui.allowUsersToSignUp.get()).not.toBeChecked();
  expect(ui.insecureWarning.query()).not.toBeInTheDocument();

  await user.click(ui.allowUsersToSignUp.get());
  await user.click(ui.allowUsersToSignUpDefinition.by(ui.save).get());
  expect(ui.allowUsersToSignUp.get()).toBeChecked();
  expect(await ui.insecureWarning.find()).toBeInTheDocument();

  await user.type(ui.workspaces.get(), 'test');
  await user.click(ui.workspacesDefinition.by(ui.save).get());
  expect(ui.insecureWarning.query()).not.toBeInTheDocument();

  await user.click(ui.workspacesDefinition.by(ui.reset).get());
  await user.click(ui.confirmReset.get());
  expect(await ui.insecureWarning.find()).toBeInTheDocument();
});

it('should show a deprecation warning if a stored workspace is not a valid slug', async () => {
  settingsHandler.set('sonar.auth.bitbucket.workspaces', ['my-workspace', 'My Workspace']);
  renderAuthentication();

  expect(await ui.displayNameDeprecatedWarning.find()).toBeInTheDocument();
});

it('should not show a deprecation warning if all stored workspaces are valid slugs', async () => {
  settingsHandler.set('sonar.auth.bitbucket.workspaces', ['my-workspace', 'other_workspace1']);
  renderAuthentication();

  expect(await ui.workspacesDefinition.find()).toBeInTheDocument();
  expect(ui.displayNameDeprecatedWarning.query()).not.toBeInTheDocument();
});

it('should not allow to save a workspace that is not a valid slug', async () => {
  renderAuthentication();
  const user = userEvent.setup();

  expect(await ui.workspacesDefinition.find()).toBeInTheDocument();

  await user.type(ui.workspaces.get(), 'My Workspace');
  expect(ui.invalidWorkspaceError.get()).toBeInTheDocument();
  expect(ui.workspacesDefinition.by(ui.save).get()).toBeDisabled();

  await user.clear(ui.workspaces.getAll()[0]);
  await user.type(ui.workspaces.getAll()[0], 'my-workspace_1');
  expect(ui.invalidWorkspaceError.query()).not.toBeInTheDocument();
  expect(ui.workspacesDefinition.by(ui.save).get()).toBeEnabled();
});

it('should let the admin edit a setting that still contains a stored display name', async () => {
  settingsHandler.set('sonar.auth.bitbucket.workspaces', ['My Workspace']);
  renderAuthentication();
  const user = userEvent.setup();

  expect(await ui.displayNameDeprecatedWarning.find()).toBeInTheDocument();

  await user.type(ui.workspaces.getAll()[1], 'new-slug');
  expect(ui.invalidWorkspaceError.query()).not.toBeInTheDocument();
  expect(ui.workspacesDefinition.by(ui.save).get()).toBeEnabled();

  await user.clear(ui.workspaces.getAll()[1]);
  await user.type(ui.workspaces.getAll()[1], 'New Display Name');
  expect(ui.invalidWorkspaceError.get()).toBeInTheDocument();
  expect(ui.workspacesDefinition.by(ui.save).get()).toBeDisabled();
});

function renderAuthentication(features: Feature[] = []) {
  renderComponent(
    <AvailableFeaturesContext.Provider value={features}>
      <Authentication definitions={definitions} />
    </AvailableFeaturesContext.Provider>,
    `?tab=${AlmKeys.BitbucketServer}`,
  );
}
