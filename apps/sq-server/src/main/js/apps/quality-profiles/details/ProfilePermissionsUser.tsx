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

import { Button, ButtonIcon, ButtonVariety, IconDelete, Text } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Avatar, Modal } from '~design-system';

import { useRemoveUserMutation } from '~sq-server-commons/queries/quality-profiles';
import { UserSelected } from '~sq-server-commons/types/types';

interface Props {
  profile: { language: string; name: string };
  user: UserSelected;
}

export function ProfilePermissionsUser({ user, profile }: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const [deleteDialogOpened, setDeleteDialogOpened] = React.useState(false);
  const { mutate: removeUser } = useRemoveUserMutation();

  const handleDelete = () => {
    removeUser(
      { language: profile.language, login: user.login, qualityProfile: profile.name },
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
        <Avatar
          className="sw:mt-25 sw:mr-3 sw:grow-0 sw:shrink-0"
          hash={user.avatar}
          name={user.name}
          size="xs"
        />
        <div className="sw:truncate fs-mask">
          <strong className="sw:typo-semibold">{user.name}</strong>
          <Text className="sw:block" isSubtle>
            {user.login}
          </Text>
        </div>
      </div>
      <ButtonIcon
        Icon={IconDelete}
        ariaLabel={formatMessage(
          { id: 'quality_profiles.permissions.remove.user_x' },
          { 0: String(user.name) },
          { ignoreTag: true },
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
              id="quality_profiles.permissions.remove.user.confirmation"
              values={{
                user: <strong>{user.name}</strong>,
              }}
            />
          }
          headerTitle={formatMessage({ id: 'quality_profiles.permissions.remove.user' })}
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
