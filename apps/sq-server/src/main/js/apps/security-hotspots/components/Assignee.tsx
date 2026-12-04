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

import { useIntl } from 'react-intl';
import { noop } from 'lodash';
import * as React from 'react';
import { Options, SingleValue } from 'react-select';
import Avatar from '~adapters/components/ui/Avatar';
import {
  LabelValueSelectOption,
  SearchSelectDropdown,
  addGlobalSuccessMessage,
} from '~design-system';
import { assignSecurityHotspot } from '~sq-server-commons/api/security-hotspots';
import { getUsers } from '~sq-server-commons/api/users';
import { CurrentUserContext } from '~sq-server-commons/context/current-user/CurrentUserContext';

import {
  Hotspot,
  HotspotResolution,
  HotspotStatus,
} from '~sq-server-commons/types/security-hotspots';
import { isLoggedIn, isUserActive } from '~sq-server-commons/types/users';

interface Props {
  hotspot: Hotspot;
  onAssigneeChange: () => Promise<void>;
}

const minSearchLength = 2;

const renderAvatar = (name?: string, avatar?: string) => (
  <Avatar hash={avatar} name={name} size="xs" />
);

export default function Assignee(props: Props) {
  const { formatMessage } = useIntl();
  const UNASSIGNED = { value: '', label: formatMessage({ id: 'unassigned' }) };

  const {
    hotspot: { assigneeUser, status, resolution, key },
  } = props;

  const { currentUser } = React.useContext(CurrentUserContext);

  const allowCurrentUserSelection =
    isLoggedIn(currentUser) && currentUser?.login !== assigneeUser?.login;

  const defaultOptions = allowCurrentUserSelection
    ? [
        UNASSIGNED,
        {
          value: currentUser.login,
          label: currentUser.name,
          Icon: renderAvatar(currentUser.name, currentUser.avatar),
        },
      ]
    : [UNASSIGNED];

  const canEdit =
    status === HotspotStatus.TO_REVIEW || resolution === HotspotResolution.ACKNOWLEDGED;

  const controlLabel = assigneeUser ? (
    <>
      <Avatar className="sw:mt-1" hash={assigneeUser.avatar} name={assigneeUser?.name} size="xs" />{' '}
      {assigneeUser.name}
    </>
  ) : (
    UNASSIGNED.label
  );

  const handleSearchAssignees = (
    query: string,
    cb: (options: Options<LabelValueSelectOption<string>>) => void,
  ) => {
    getUsers({ q: query })
      .then((result) => {
        const options: Array<LabelValueSelectOption<string>> = result.users
          .filter(isUserActive)
          .map((u) => ({
            label: u.name ?? u.login,
            value: u.login,
            Icon: renderAvatar(u.name, u.avatar),
          }));

        cb(options);
      })
      .catch(() => {
        cb([]);
      });
  };

  const handleAssign = (userOption: SingleValue<LabelValueSelectOption<string>>) => {
    if (userOption) {
      assignSecurityHotspot(key, {
        assignee: userOption.value,
      })
        .then(() => {
          props.onAssigneeChange();

          addGlobalSuccessMessage(
            userOption.value
              ? formatMessage(
                  { id: 'hotspots.assign.success' },
                  { 0: String(userOption.label) },
                  { ignoreTag: true },
                )
              : formatMessage({ id: 'hotspots.assign.unassign.success' }),
          );
        })
        .catch(noop);
    }
  };

  return (
    <SearchSelectDropdown
      aria-label={formatMessage({ id: 'search.search_for_users' })}
      controlAriaLabel={formatMessage({ id: 'hotspots.assignee.change_user' })}
      controlLabel={controlLabel}
      defaultOptions={defaultOptions}
      isDisabled={!canEdit || !isLoggedIn(currentUser)}
      isDiscreet
      loadOptions={handleSearchAssignees}
      minLength={minSearchLength}
      onChange={handleAssign}
      placeholder={formatMessage({ id: 'search.search_for_users' })}
      size="medium"
    />
  );
}
