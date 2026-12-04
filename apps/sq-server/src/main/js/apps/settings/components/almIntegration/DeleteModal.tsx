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

import { FormattedMessage, useIntl } from 'react-intl';
import ConfirmModal from '~sq-server-commons/components/controls/ConfirmModal';

export interface DeleteModalProps {
  id?: string;
  isOpen: boolean;
  onCancel: () => void;
  onDelete: (id: string) => void;
  projectCount?: number;
}

function showProjectCountWarning(projectCount?: number) {
  if (projectCount === undefined) {
    return (
      <p>
        <FormattedMessage id="settings.almintegration.delete.no_info" />
      </p>
    );
  }

  return projectCount ? (
    <p>
      <FormattedMessage
        id="settings.almintegration.delete.info"
        ignoreTag
        values={{ 0: String(projectCount) }}
      />{' '}
    </p>
  ) : null;
}

export default function DeleteModal({
  id,
  isOpen,
  onDelete,
  onCancel,
  projectCount,
}: DeleteModalProps) {
  const { formatMessage } = useIntl();

  return (
    <ConfirmModal
      confirmButtonText={formatMessage({ id: 'delete' })}
      confirmData={id}
      header={formatMessage({ id: 'settings.almintegration.delete.header' })}
      isDestructive
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={onDelete}
    >
      <>
        <p className="sw:mb-2">
          <FormattedMessage
            id="settings.almintegration.delete.message"
            values={{ id: <b>{id}</b> }}
          />
        </p>
        {showProjectCountWarning(projectCount)}
      </>
    </ConfirmModal>
  );
}
