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

import {
  ButtonIcon,
  ButtonSize,
  DropdownMenu,
  IconMoreVertical,
  Spinner,
} from '@sonarsource/echoes-react';
import { noop } from 'lodash';
import { useState } from 'react';
import { throwGlobalError } from '~adapters/helpers/error';
import { getComponentNavigation } from '~sq-server-commons/api/navigation';
import { Project } from '~sq-server-commons/api/project-management';

import { getComponentPermissionsUrl } from '~sq-server-commons/helpers/urls';
import { LoggedInUser } from '~sq-server-commons/types/users';
import ApplyTemplate from '../permissions/project/components/ApplyTemplate';
import RestoreAccessModal from './RestoreAccessModal';
import { FormattedMessage, useIntl } from 'react-intl';

export interface Props {
  currentUser: Pick<LoggedInUser, 'login' | 'local'>;
  project: Project;
}

export default function ProjectRowActions({ currentUser, project }: Props) {
  const { formatMessage } = useIntl();

  const [applyTemplateModal, setApplyTemplateModal] = useState(false);
  const [hasAccess, setHasAccess] = useState<boolean | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [restoreAccessModal, setRestoreAccessModal] = useState(false);

  const fetchPermissions = async () => {
    setLoading(true);

    try {
      const { configuration } = await getComponentNavigation({ component: project.key });
      const hasAccess = Boolean(configuration?.showPermissions && configuration?.canBrowseProject);
      setHasAccess(hasAccess);
      setLoading(false);
    } catch (error) {
      throwGlobalError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDropdownOpen = () => {
    if (hasAccess === undefined && !loading) {
      fetchPermissions();
    }
  };

  const handleRestoreAccessDone = () => {
    setRestoreAccessModal(false);
    setHasAccess(true);
  };

  return (
    <>
      <DropdownMenu
        id="project-management-action-dropdown"
        items={
          <>
            <Spinner className="sw:flex sw:ml-3 sw:my-2" isLoading={loading}>
              <>
                {hasAccess === true && (
                  <DropdownMenu.ItemLink to={getComponentPermissionsUrl(project.key)}>
                    <FormattedMessage
                      id={project.managed ? 'show_permissions' : 'edit_permissions'}
                    />
                  </DropdownMenu.ItemLink>
                )}
                {hasAccess === false && (!project.managed || currentUser.local) ? (
                  <DropdownMenu.ItemButton
                    className="it__restore-access"
                    onClick={() => {
                      setRestoreAccessModal(true);
                    }}
                  >
                    <FormattedMessage id="global_permissions.restore_access" />
                  </DropdownMenu.ItemButton>
                ) : (
                  hasAccess === false && (
                    <DropdownMenu.ItemButton isDisabled onClick={noop}>
                      <FormattedMessage id="global_permissions.no_actions_available" />
                    </DropdownMenu.ItemButton>
                  )
                )}
              </>
            </Spinner>

            {!project.managed && (
              <DropdownMenu.ItemButton
                className="it__apply-template"
                onClick={() => {
                  setApplyTemplateModal(true);
                }}
              >
                <FormattedMessage id="projects_role.apply_template" />
              </DropdownMenu.ItemButton>
            )}
          </>
        }
        onOpen={handleDropdownOpen}
      >
        <ButtonIcon
          Icon={IconMoreVertical}
          ariaLabel={formatMessage(
            { id: 'projects_management.show_actions_for_x' },
            { 0: String(project.name) },
            { ignoreTag: true },
          )}
          className="it__user-actions-toggle"
          size={ButtonSize.Medium}
        />
      </DropdownMenu>
      {restoreAccessModal && (
        <RestoreAccessModal
          currentUser={currentUser}
          onClose={() => {
            setRestoreAccessModal(false);
          }}
          onRestoreAccess={handleRestoreAccessDone}
          project={project}
        />
      )}
      {applyTemplateModal && (
        <ApplyTemplate
          onClose={() => {
            setApplyTemplateModal(false);
          }}
          project={project}
        />
      )}
    </>
  );
}
