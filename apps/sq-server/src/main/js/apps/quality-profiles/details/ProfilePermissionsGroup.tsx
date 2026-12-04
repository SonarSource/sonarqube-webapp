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

import { Button, ButtonIcon, ButtonVariety, IconDelete } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { GenericAvatar, Modal, UserGroupIcon } from '~design-system';
import { translateWithParameters } from '~sq-server-commons/helpers/l10n';
import { useRemoveGroupMutation } from '~sq-server-commons/queries/quality-profiles';
import { Group } from './ProfilePermissions';

interface Props {
  group: Group;
  profile: { language: string; name: string };
}

export function ProfilePermissionsGroup({ group, profile }: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const [deleteDialogOpened, setDeleteDialogOpened] = React.useState(false);
  const { mutate: removeGroup } = useRemoveGroupMutation();

  const handleDelete = () => {
    removeGroup(
      { group: group.name, language: profile.language, qualityProfile: profile.name },
      {
        onSuccess: () => {
          setDeleteDialogOpened(false);
        },
      },
    );
  };

  return (
    <div className="sw:flex sw:items-center sw:justify-between">
      <div className="sw:flex sw:truncate">
        <GenericAvatar
          Icon={UserGroupIcon}
          className="sw:mt-25 sw:mr-3 sw:grow-0 sw:shrink-0"
          name={group.name}
          size="xs"
        />
        <strong className="sw:typo-semibold sw:truncate">{group.name}</strong>
      </div>
      <ButtonIcon
        Icon={IconDelete}
        ariaLabel={translateWithParameters(
          'quality_profiles.permissions.remove.group_x',
          group.name,
        )}
        onClick={() => {
          setDeleteDialogOpened(true);
        }}
        variety={ButtonVariety.DangerGhost}
      />
      {deleteDialogOpened && (
        <Modal
          body={
            <FormattedMessage
              id="quality_profiles.permissions.remove.group.confirmation"
              values={{
                user: <strong>{group.name}</strong>,
              }}
            />
          }
          headerTitle={formatMessage({ id: 'quality_profiles.permissions.remove.group' })}
          onClose={() => {
            setDeleteDialogOpened(false);
          }}
          primaryButton={
            <Button hasAutoFocus onClick={handleDelete} variety={ButtonVariety.Danger}>
              <FormattedMessage id="remove" />
            </Button>
          }
          secondaryButtonLabel={formatMessage({ id: 'cancel' })}
        />
      )}
    </div>
  );
}
