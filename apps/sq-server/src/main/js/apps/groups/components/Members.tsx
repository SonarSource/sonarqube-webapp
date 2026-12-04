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
import {
  ButtonIcon,
  ButtonSize,
  ButtonVariety,
  IconEdit,
  IconMoreVertical,
} from '@sonarsource/echoes-react';
import * as React from 'react';

import { Group } from '~sq-server-commons/types/types';
import EditMembersModal from './EditMembersModal';
import ViewMembersModal from './ViewMembersModal';

interface Props {
  group: Group;
  isManaged: boolean;
  onEdit: () => void;
}

export default function Members(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const [openModal, setOpenModal] = React.useState(false);
  const { isManaged, group } = props;

  const handleModalClose = () => {
    setOpenModal(false);
    if (!isManaged && !group.default) {
      props.onEdit();
    }
  };

  const isReadonly = isManaged || group.default;

  const title = formatMessage(
    { id: isReadonly ? 'groups.users.view' : 'groups.users.edit' },
    { 0: String(group.name) },
    { ignoreTag: true },
  );

  return (
    <>
      <ButtonIcon
        Icon={isReadonly ? IconMoreVertical : IconEdit}
        ariaLabel={title}
        className="sw:ml-2"
        onClick={() => {
          setOpenModal(true);
        }}
        size={ButtonSize.Medium}
        variety={ButtonVariety.DefaultGhost}
      />
      {openModal &&
        (isReadonly ? (
          <ViewMembersModal group={group} isManaged={isManaged} onClose={handleModalClose} />
        ) : (
          <EditMembersModal group={group} onClose={handleModalClose} />
        ))}
    </>
  );
}
