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
import { useIntl } from 'react-intl';
import { SelectAsync, SelectOption } from '@sonarsource/echoes-react';
import * as React from 'react';
import { searchAssignees } from '~adapters/api/users';
import Avatar from '~adapters/components/ui/Avatar';
import { isDefined } from '~shared/helpers/types';
import { CurrentUserContext } from '~sq-server-commons/context/current-user/CurrentUserContext';

import { Issue } from '~sq-server-commons/types/types';
import { RestUser, UserActive, isLoggedIn, isUserActive } from '~sq-server-commons/types/users';

// exported for test
export const MIN_QUERY_LENGTH = 2;

interface Option extends SelectOption {
  Icon?: React.JSX.Element;
}

export interface AssigneeSelectProps {
  className?: string;
  inputId: string;
  issues: Issue[];
  label: string;
  onAssigneeSelect: (assigneeKey: string) => void;
  selectedAssigneeKey?: string;
}

function userToOption(user: RestUser | UserActive) {
  const userInfo = user.name ?? user.login;
  return {
    value: user.login,
    label: isUserActive(user)
      ? userInfo
      : getIntl().formatMessage(
          { id: 'user.x_deleted' },
          { 0: String(userInfo) },
          { ignoreTag: true },
        ),
    Icon: <Avatar className="sw:my-1" hash={user.avatar} name={user.name} size="xs" />,
  };
}

export default function AssigneeSelect(props: Readonly<AssigneeSelectProps>) {
  const { formatMessage } = useIntl();
  const UNASSIGNED = React.useMemo(
    () => ({ value: '', label: formatMessage({ id: 'unassigned' }) }),
    [formatMessage],
  );

  const { className, issues, inputId, label, selectedAssigneeKey } = props;

  const { currentUser } = React.useContext(CurrentUserContext);

  const [options, setOptions] = React.useState<Option[]>();

  const defaultOptions = React.useMemo((): Option[] => {
    const allowCurrentUserSelection =
      isLoggedIn(currentUser) && issues.some((issue) => currentUser.login !== issue.assignee);

    return allowCurrentUserSelection ? [UNASSIGNED, userToOption(currentUser)] : [UNASSIGNED];
  }, [currentUser, issues, UNASSIGNED]);

  const handleAssigneeSearch = React.useCallback(async (query: string) => {
    if (query.length < MIN_QUERY_LENGTH) {
      setOptions(undefined);
      return;
    }

    const assignees = await searchAssignees({ q: query }).then(({ results }) =>
      results.map(userToOption),
    );

    setOptions(assignees);
  }, []);

  return (
    <SelectAsync
      ariaLabel={formatMessage({ id: 'issue_bulk_change.assignee.change' })}
      className={className}
      data={options ?? defaultOptions}
      helpText={formatMessage(
        { id: 'select.search.tooShort' },
        { 0: String(MIN_QUERY_LENGTH) },
        { ignoreTag: true },
      )}
      id={inputId}
      label={label}
      labelNotFound={formatMessage({ id: 'select.search.noMatches' })}
      onChange={props.onAssigneeSelect}
      onSearch={handleAssigneeSearch}
      optionComponent={AssigneeOption}
      value={selectedAssigneeKey}
      width="large"
    />
  );
}

function AssigneeOption(props: Readonly<Option>) {
  const { Icon, label } = props;

  return (
    <div className="sw:flex sw:flex-nowrap sw:items-center sw:overflow-hidden">
      {isDefined(Icon) && <span className="sw:mr-2">{Icon}</span>}
      <span className="sw:whitespace-nowrap sw:text-ellipsis">{label}</span>
    </div>
  );
}
