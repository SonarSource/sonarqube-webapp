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

import { useIntl, FormattedMessage } from 'react-intl';
import { Button } from '@sonarsource/echoes-react';
import * as React from 'react';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';

import { Update } from '~sq-server-commons/types/plugins';

interface Props {
  disabled: boolean;
  onClick: (update: Update) => void;
  update: Update;
}

export default function PluginUpdateButton(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { disabled, onClick, update } = props;

  const handleClick = React.useCallback(() => {
    onClick(update);
  }, [onClick, update]);

  if (update.status !== 'COMPATIBLE' || !update.release) {
    return null;
  }
  return (
    <Tooltip content={formatMessage({ id: 'marketplace.requires_restart' })}>
      <Button isDisabled={disabled} onClick={handleClick}>
        <FormattedMessage
          id="marketplace.update_to_x"
          ignoreTag
          values={{ 0: String(update.release.version) }}
        />
      </Button>
    </Tooltip>
  );
}
