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

import { Link, MessageCallout, MessageVariety } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useAppState } from '~sq-server-commons/context/app-state/withAppStateContext';

import { getGlobalSettingsUrl } from '~sq-server-commons/helpers/urls';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { ALM_INTEGRATION_CATEGORY } from '../../../settings/constants';

export interface WrongBindingCountAlertProps {
  alm: AlmKeys;
}

export default function WrongBindingCountAlert(props: WrongBindingCountAlertProps) {
  const { formatMessage } = useIntl();

  const { alm } = props;
  const { canAdmin } = useAppState();

  return (
    <MessageCallout className="sw:mb-2" variety={MessageVariety.Danger}>
      {canAdmin ? (
        <FormattedMessage
          id="onboarding.create_project.wrong_binding_count.admin"
          values={{
            alm: formatMessage({ id: ['onboarding.alm', alm].join('.') }),
            url: (
              <Link to={getGlobalSettingsUrl(ALM_INTEGRATION_CATEGORY)}>
                <FormattedMessage id="settings.page" />
              </Link>
            ),
          }}
        />
      ) : (
        <FormattedMessage
          id="onboarding.create_project.wrong_binding_count"
          values={{
            alm: formatMessage({ id: ['onboarding.alm', alm].join('.') }),
          }}
        />
      )}
    </MessageCallout>
  );
}
