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

import { Button, MessageCallout, MessageVariety } from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import {
  CI_CONFIGURATION_POLL_INTERVAL_MS,
  isTerminalCiConfigurationRunStatus,
} from '~shared/helpers/ci-configuration';
import { useCiConfigurationRunsQuery } from '~shared/queries/ci-configuration';

interface Props {
  onView: (runId: string) => void;
}

/** Points back to the latest run when it is still going, e.g. after its window was closed. */
export function CiConfigurationActiveRunNotice({ onView }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const organizationKey = useOnboardingOrganizationKey();
  const { data: latestRun } = useCiConfigurationRunsQuery(
    { organizationKey, pageSize: 1 },
    {
      refetchInterval: ({ state }) => {
        const latestStatus = state.data?.runs.at(0)?.status;

        return latestStatus !== undefined && !isTerminalCiConfigurationRunStatus(latestStatus)
          ? CI_CONFIGURATION_POLL_INTERVAL_MS
          : false;
      },
      select: (response) => response.runs.at(0),
    },
  );

  if (latestRun === undefined || isTerminalCiConfigurationRunStatus(latestRun.status)) {
    return null;
  }

  return (
    <MessageCallout
      action={
        <Button
          onClick={() => {
            onView(latestRun.id);
          }}
        >
          {formatMessage({ id: 'onboarding_dashboard.ci_configuration.notice.view' })}
        </Button>
      }
      announcementMode="status"
      className="sw:mb-4"
      variety={MessageVariety.Info}
    >
      {formatMessage({ id: 'onboarding_dashboard.ci_configuration.notice.active_run' })}
    </MessageCallout>
  );
}
