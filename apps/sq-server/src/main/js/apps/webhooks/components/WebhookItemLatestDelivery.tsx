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

import {
  ButtonIcon,
  ButtonSize,
  IconMoreVertical,
  IconCheckCircle,
  IconError,
} from '@sonarsource/echoes-react';
import { useState } from 'react';
import DateTimeFormatter from '~shared/components/intl/DateTimeFormatter';

import { WebhookResponse } from '~sq-server-commons/types/webhook';
import LatestDeliveryForm from './LatestDeliveryForm';
import { FormattedMessage, useIntl } from 'react-intl';

interface Props {
  webhook: WebhookResponse;
}

export default function WebhookItemLatestDelivery({ webhook }: Props) {
  const { formatMessage } = useIntl();

  const [modalOpen, setModalOpen] = useState(false);

  if (!webhook.latestDelivery) {
    return (
      <span>
        <FormattedMessage id="webhooks.last_execution.none" />
      </span>
    );
  }

  return (
    <div className="sw:flex sw:items-center">
      {webhook.latestDelivery.success ? (
        <IconCheckCircle color="echoes-color-icon-success" />
      ) : (
        <IconError color="echoes-color-icon-danger" />
      )}
      <div className="sw:ml-2 sw:flex sw:items-center">
        <DateTimeFormatter date={webhook.latestDelivery.at} />
        <span
          title={formatMessage(
            { id: 'webhooks.last_execution.open_for_x' },
            { 0: String(webhook.name) },
            { ignoreTag: true },
          )}
        >
          <ButtonIcon
            Icon={IconMoreVertical}
            ariaLabel={formatMessage(
              { id: 'webhooks.last_execution.open_for_x' },
              { 0: String(webhook.name) },
              { ignoreTag: true },
            )}
            className="sw:ml-2"
            onClick={() => {
              setModalOpen(true);
            }}
            size={ButtonSize.Medium}
          />
        </span>
      </div>

      {modalOpen && (
        <LatestDeliveryForm
          delivery={webhook.latestDelivery}
          onClose={() => {
            setModalOpen(false);
          }}
          webhook={webhook}
        />
      )}
    </div>
  );
}
