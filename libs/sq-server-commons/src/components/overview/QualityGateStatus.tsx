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
import { Display, Text, ToggleTip } from '@sonarsource/echoes-react';
import { ReactNode } from 'react';
import { QGStatus } from '~shared/types/common';
import { QualityGateIndicator } from '../../design-system';

interface Props {
  status?: QGStatus;
  /** Content rendered inline next to the status title (e.g. the Quality Gate History link). */
  statusSuffix?: ReactNode;
}

export default function QualityGateStatus(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { status = 'NONE', statusSuffix } = props;

  return (
    <div className="sw:flex sw:gap-3" data-spotlight-id="cayc-promotion-3">
      <QualityGateIndicator size="xl" status={status} />
      <div className="sw:flex sw:flex-col sw:ml-2 sw:justify-around">
        <div className="sw:flex sw:items-center">
          <Text isSubtle>
            <FormattedMessage id="overview.quality_gate" />
          </Text>
          <ToggleTip
            ariaLabel={formatMessage({ id: 'toggle_tip.aria_label.quality_gate' })}
            className="sw:ml-2"
            description={formatMessage({ id: 'overview.quality_gate.help' })}
            title={formatMessage({ id: 'overview.quality_gate' })}
          />
        </div>
        <div className="sw:flex sw:items-center sw:gap-2">
          <Display>
            <FormattedMessage
              id={['metric.level', status === 'NONE' ? 'NOT_COMPUTED' : status].join('.')}
            />
          </Display>
          {statusSuffix}
        </div>
      </div>
    </div>
  );
}
