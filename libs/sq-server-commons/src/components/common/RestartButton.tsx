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

import { getIntl } from '../../helpers/l10nBundle';
import { FormattedMessage } from 'react-intl';
import { Button, ButtonVariety } from '@sonarsource/echoes-react';
import * as React from 'react';
import { restart } from '../../api/system';

import { SysStatus } from '../../types/types';
import ConfirmButton from '../controls/ConfirmButton';

interface Props {
  className?: string;
  fetchSystemStatus: () => void;
  systemStatus?: SysStatus;
}

export default class RestartButton extends React.PureComponent<Props> {
  handleConfirm = () => restart().then(this.props.fetchSystemStatus);

  render() {
    const { className, systemStatus } = this.props;
    return (
      <ConfirmButton
        confirmButtonText={getIntl().formatMessage({ id: 'restart' })}
        modalBody={
          <>
            <p className="sw:my-2">
              <FormattedMessage id="system.are_you_sure_to_restart" />
            </p>
            <p className="sw:mb-2">
              <FormattedMessage id="system.forcing_shutdown_not_recommended" />
            </p>
            <p>
              <FormattedMessage id="system.restart_does_not_reload_sonar_properties" />
            </p>
          </>
        }
        modalHeader={getIntl().formatMessage({ id: 'system.restart_server' })}
        onConfirm={this.handleConfirm}
      >
        {({ onClick }) => (
          <Button
            className={className}
            isDisabled={systemStatus !== 'UP'}
            onClick={onClick}
            variety={ButtonVariety.DangerOutline}
          >
            {systemStatus === 'RESTARTING' ? (
              <FormattedMessage id="system.restart_in_progress" />
            ) : (
              <FormattedMessage id="system.restart_server" />
            )}
          </Button>
        )}
      </ConfirmButton>
    );
  }
}
