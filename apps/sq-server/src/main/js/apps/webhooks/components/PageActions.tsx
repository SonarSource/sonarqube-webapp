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

import { Button, ButtonVariety } from '@sonarsource/echoes-react';
import { useState } from 'react';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';

import CreateWebhookForm from './CreateWebhookForm';

import { FormattedMessage, useIntl } from 'react-intl';

interface Props {
  loading: boolean;
  onCreate: (data: { name: string; secret?: string; url: string }) => Promise<void>;
  webhooksCount: number;
}

export const WEBHOOKS_LIMIT = 10;

export default function PageActions(props: Props) {
  const { formatMessage } = useIntl();

  const { loading, onCreate, webhooksCount } = props;

  const [openCreate, setOpenCreate] = useState(false);

  function handleCreateClose() {
    setOpenCreate(false);
  }

  function handleCreateOpen() {
    setOpenCreate(true);
  }

  if (loading) {
    return null;
  }

  if (webhooksCount >= WEBHOOKS_LIMIT) {
    return (
      <Tooltip
        content={formatMessage(
          { id: 'webhooks.maximum_reached' },
          { 0: String(WEBHOOKS_LIMIT) },
          { ignoreTag: true },
        )}
      >
        <Button className="it__webhook-create" isDisabled variety={ButtonVariety.Primary}>
          <FormattedMessage id="create" />
        </Button>
      </Tooltip>
    );
  }

  return (
    <>
      <Button
        className="it__webhook-create"
        onClick={handleCreateOpen}
        variety={ButtonVariety.Primary}
      >
        <FormattedMessage id="create" />
      </Button>
      {openCreate && <CreateWebhookForm onClose={handleCreateClose} onDone={onCreate} />}
    </>
  );
}
