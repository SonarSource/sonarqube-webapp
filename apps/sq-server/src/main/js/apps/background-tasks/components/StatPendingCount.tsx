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

import { ButtonIcon, ButtonVariety, IconDelete } from '@sonarsource/echoes-react';
import ConfirmButton from '~sq-server-commons/components/controls/ConfirmButton';
import withAppStateContext from '~sq-server-commons/context/app-state/withAppStateContext';

import { AppState } from '~sq-server-commons/types/appstate';

import { FormattedMessage, useIntl } from 'react-intl';

export interface Props {
  appState: AppState;
  onCancelAllPending: () => void;
  pendingCount?: number;
}

function StatPendingCount({ appState, onCancelAllPending, pendingCount }: Readonly<Props>) {
  const { formatMessage } = useIntl();

  if (pendingCount === undefined) {
    return null;
  }

  return (
    <div className="sw:flex sw:items-center">
      <span className="sw:typo-lg-semibold sw:mr-1">{pendingCount}</span>
      <FormattedMessage id="background_tasks.pending" />
      {appState.canAdmin && pendingCount > 0 && (
        <ConfirmButton
          cancelButtonText={formatMessage({ id: 'close' })}
          confirmButtonText={formatMessage({ id: 'background_tasks.cancel_all_tasks.submit' })}
          isDestructive
          modalBody={formatMessage({ id: 'background_tasks.cancel_all_tasks.text' })}
          modalHeader={formatMessage({ id: 'background_tasks.cancel_all_tasks' })}
          onConfirm={onCancelAllPending}
        >
          {({ onClick }) => (
            <ButtonIcon
              Icon={IconDelete}
              ariaLabel={formatMessage({ id: 'background_tasks.cancel_all_tasks' })}
              className="sw:ml-1"
              onClick={onClick}
              variety={ButtonVariety.DangerGhost}
            />
          )}
        </ConfirmButton>
      )}
    </div>
  );
}

export default withAppStateContext(StatPendingCount);
