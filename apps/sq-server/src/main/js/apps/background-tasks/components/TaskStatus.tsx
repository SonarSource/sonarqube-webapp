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
  Spinner,
  IconClock,
  IconCheckCircle,
  IconError,
  IconWarning,
} from '@sonarsource/echoes-react';
import * as React from 'react';
import { ContentCell } from '~design-system';
import { translate } from '~sq-server-commons/helpers/l10n';
import { TaskStatuses } from '~sq-server-commons/types/tasks';

interface Props {
  status: string;
}

interface StatusDataDictionnary {
  [key: string]: StatusDataType;
}

interface StatusDataType {
  iconComponent: React.ReactElement<any>;
  textKey: string;
}

const STATUS_ENUM: StatusDataDictionnary = {
  [TaskStatuses.Pending]: {
    iconComponent: <IconClock />,
    textKey: 'background_task.status.PENDING',
  },
  [TaskStatuses.InProgress]: {
    iconComponent: <Spinner />,
    textKey: 'background_task.status.IN_PROGRESS',
  },
  [TaskStatuses.Success]: {
    iconComponent: <IconCheckCircle color="echoes-color-icon-success" />,
    textKey: 'background_task.status.SUCCESS',
  },
  [TaskStatuses.Failed]: {
    iconComponent: <IconError color="echoes-color-icon-danger" />,
    textKey: 'background_task.status.FAILED',
  },
  [TaskStatuses.Canceled]: {
    iconComponent: <IconWarning color="echoes-color-icon-warning" />,
    textKey: 'background_task.status.CANCELED',
  },
};

export default function TaskStatus({ status }: Readonly<Props>) {
  const statusData = STATUS_ENUM[status];

  if (!statusData) {
    return <ContentCell />;
  }

  return (
    <ContentCell>
      <div className="sw:flex sw:gap-1 sw:items-center">
        {statusData.iconComponent}
        {translate(statusData.textKey)}
      </div>
    </ContentCell>
  );
}
