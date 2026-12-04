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

import { GitlabConfiguration } from '~sq-server-commons/types/provisioning';
import TestConfiguration from './TestConfiguration';

const intlPrefix = 'settings.authentication.gitlab.configuration';

interface Props {
  configuration: GitlabConfiguration | undefined;
  loading: boolean;
  onRecheck: () => void;
}

export default function GitLabConfigurationValidity(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { configuration, loading } = props;
  const message =
    configuration?.errorMessage ??
    formatMessage({ id: `${intlPrefix}.valid.${configuration?.provisioningType}` });
  const variant = configuration?.errorMessage ? 'danger' : 'success';

  return (
    <TestConfiguration
      flagMessageContent={message}
      flagMessageLabel={message}
      flagMessageVariant={variant}
      loading={loading}
      onTestConf={props.onRecheck}
    />
  );
}
