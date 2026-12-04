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

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { ButtonIcon, DropdownMenu, IconMoreVertical } from '@sonarsource/echoes-react';
import { difference } from 'lodash';
import * as React from 'react';
import { withRouter } from '~shared/components/hoc/withRouter';
import { Router } from '~shared/types/router';
import {
  deletePermissionTemplate,
  setDefaultPermissionTemplate,
  updatePermissionTemplate,
} from '~sq-server-commons/api/permissions';

import { queryToSearchString } from '~shared/helpers/query';
import { PermissionTemplate } from '~sq-server-commons/types/types';
import { PERMISSION_TEMPLATES_PATH } from '../utils';
import DeleteForm from './DeleteForm';
import Form from './Form';
import { SetDefaultConfirmationModal } from './SetDefaultConfirmationModal';
import { FormattedMessage } from 'react-intl';

interface Props {
  fromDetails?: boolean;
  permissionTemplate: PermissionTemplate;
  refresh: () => void;
  router: Router;
  topQualifiers: string[];
}

interface State {
  deleteForm: boolean;
  updateModal: boolean;
  defaultQualifier?: string;
}

class ActionsCell extends React.PureComponent<Props, State> {
  mounted = false;
  state: State = { deleteForm: false, updateModal: false };

  componentDidMount() {
    this.mounted = true;
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  handleUpdateClick = () => {
    this.setState({ updateModal: true });
  };

  handleCloseUpdateModal = () => {
    if (this.mounted) {
      this.setState({ updateModal: false });
    }
  };

  handleSubmitUpdateModal = (data: {
    description: string;
    name: string;
    projectKeyPattern: string;
  }) => {
    return updatePermissionTemplate({ id: this.props.permissionTemplate.id, ...data }).then(
      this.props.refresh,
    );
  };

  handleDeleteClick = () => {
    this.setState({ deleteForm: true });
  };

  handleCloseDeleteForm = () => {
    if (this.mounted) {
      this.setState({ deleteForm: false });
    }
  };

  handleDeleteSubmit = () => {
    return deletePermissionTemplate({ templateId: this.props.permissionTemplate.id }).then(() => {
      this.props.router.replace(PERMISSION_TEMPLATES_PATH);
      this.props.refresh();
    });
  };

  setDefault = (qualifier: string) => () => {
    const hasPermissions = this.props.permissionTemplate.permissions.some(
      ({ usersCount, groupsCount, withProjectCreator }) =>
        usersCount > 0 || groupsCount > 0 || withProjectCreator,
    );

    if (!hasPermissions) {
      this.setState({ defaultQualifier: qualifier });
      return;
    }

    setDefaultPermissionTemplate(this.props.permissionTemplate.id, qualifier).then(
      this.props.refresh,
      () => {},
    );
  };

  handleCloseDefaultConfirmation = () => {
    if (this.mounted) {
      this.setState({ defaultQualifier: undefined });
    }
  };

  getAvailableQualifiers() {
    return difference(this.props.topQualifiers, this.props.permissionTemplate.defaultFor);
  }

  renderSetDefaultsControl() {
    const availableQualifiers = this.getAvailableQualifiers();

    if (availableQualifiers.length === 0) {
      return null;
    }

    return this.props.topQualifiers.length === 1
      ? this.renderIfSingleTopQualifier(availableQualifiers)
      : this.renderIfMultipleTopQualifiers(availableQualifiers);
  }

  renderSetDefaultLink(qualifier: string, child: React.ReactNode) {
    return (
      <DropdownMenu.ItemButton
        className="js-set-default"
        data-qualifier={qualifier}
        key={qualifier}
        onClick={this.setDefault(qualifier)}
      >
        {child}
      </DropdownMenu.ItemButton>
    );
  }

  renderIfSingleTopQualifier(availableQualifiers: string[]) {
    return availableQualifiers.map((qualifier) =>
      this.renderSetDefaultLink(
        qualifier,
        <span>
          <FormattedMessage id="permission_templates.set_default" />
        </span>,
      ),
    );
  }

  renderIfMultipleTopQualifiers(availableQualifiers: string[]) {
    return availableQualifiers.map((qualifier) =>
      this.renderSetDefaultLink(
        qualifier,
        <span>
          <FormattedMessage id="permission_templates.set_default_for" />{' '}
          <FormattedMessage id={['qualifiers', qualifier].join('.')} />
        </span>,
      ),
    );
  }

  render() {
    const { permissionTemplate: t } = this.props;

    return (
      <>
        <DropdownMenu
          id={`permission-template-actions-${t.id}`}
          items={
            <>
              {this.renderSetDefaultsControl()}

              {!this.props.fromDetails && (
                <DropdownMenu.ItemLink
                  to={{
                    pathname: PERMISSION_TEMPLATES_PATH,
                    search: queryToSearchString({ id: t.id }),
                  }}
                >
                  <FormattedMessage id="edit_permissions" />
                </DropdownMenu.ItemLink>
              )}

              <DropdownMenu.ItemButton className="js-update" onClick={this.handleUpdateClick}>
                <FormattedMessage id="update_details" />
              </DropdownMenu.ItemButton>

              {t.defaultFor.length === 0 && (
                <DropdownMenu.ItemButtonDestructive
                  className="js-delete"
                  onClick={this.handleDeleteClick}
                >
                  <FormattedMessage id="delete" />
                </DropdownMenu.ItemButtonDestructive>
              )}
            </>
          }
        >
          <ButtonIcon
            Icon={IconMoreVertical}
            ariaLabel={getIntl().formatMessage(
              { id: 'permission_templates.show_actions_for_x' },
              { 0: String(t.name) },
              { ignoreTag: true },
            )}
            className="it__permission-actions"
          />
        </DropdownMenu>
        {this.state.defaultQualifier !== undefined && (
          <SetDefaultConfirmationModal
            onClose={this.handleCloseDefaultConfirmation}
            onSuccess={this.props.refresh}
            permissionTemplate={t}
            qualifier={this.state.defaultQualifier}
          />
        )}
        {this.state.updateModal && (
          <Form
            confirmButtonText={getIntl().formatMessage({ id: 'update_verb' })}
            header={getIntl().formatMessage({ id: 'permission_template.edit_template' })}
            onClose={this.handleCloseUpdateModal}
            onSubmit={this.handleSubmitUpdateModal}
            permissionTemplate={t}
          />
        )}
        {this.state.deleteForm && (
          <DeleteForm
            onClose={this.handleCloseDeleteForm}
            onSubmit={this.handleDeleteSubmit}
            permissionTemplate={t}
          />
        )}
      </>
    );
  }
}

export default withRouter(ActionsCell);
