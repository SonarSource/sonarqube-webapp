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
  Badge,
  Button,
  Card,
  Table,
  TableCellJustify,
  TableVariety,
  Text,
} from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import {
  CI_CONFIGURATION_POLL_INTERVAL_MS,
  isTerminalCiConfigurationRunStatus,
} from '~shared/helpers/ci-configuration';
import { useCiConfigurationRunsQuery } from '~shared/queries/ci-configuration';
import { CiConfigurationRun } from '~shared/types/ci-configuration';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { useOnboardingDashboardTracking } from '../telemetry/OnboardingDashboardTelemetry';
import { RUN_STATUS_BADGE_VARIETIES, RUN_STATUS_LABEL_KEYS } from './ciConfigurationLabels';
import { useCiConfigurationCapabilities } from './useCiConfigurationCapabilities';
import { useCiConfigurationRunParam } from './useCiConfigurationRunParam';

const MESSAGE_PREFIX = 'onboarding_dashboard.ci_configuration';
const RUNS_SHOWN = 5;
const GRID_TEMPLATE = 'minmax(10rem, 1fr) minmax(8rem, auto) minmax(14rem, 2fr) min-content';

/**
 * The latest CI configuration runs, so that a run stays reachable once its window is closed.
 * Renders nothing where the product cannot configure CI, for readers who cannot create projects,
 * and while no run has been started yet.
 */
export function CiConfigurationRunsCard() {
  const { runs } = useCiConfigurationCapabilities();

  return runs ? <RunsCard /> : null;
}

function RunsCard() {
  const { formatMessage } = useIntl();
  const canCreateProjects = useCanCreateProjects();
  const { openRun } = useCiConfigurationRunParam();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const organizationKey = useOnboardingOrganizationKey();
  const { data: runs } = useCiConfigurationRunsQuery(
    { organizationKey, pageSize: RUNS_SHOWN },
    {
      enabled: canCreateProjects,
      refetchInterval: ({ state }) =>
        state.data?.runs.some((run) => !isTerminalCiConfigurationRunStatus(run.status))
          ? CI_CONFIGURATION_POLL_INTERVAL_MS
          : false,
      select: (response) => response.runs,
    },
  );

  if (!canCreateProjects || runs === undefined || runs.length === 0) {
    return null;
  }

  const title = formatMessage({ id: `${MESSAGE_PREFIX}.runs.title` });

  return (
    <Card>
      <Card.Header
        description={formatMessage({ id: `${MESSAGE_PREFIX}.runs.description` })}
        title={title}
      />
      <Card.Body>
        <Table ariaLabel={title} gridTemplate={GRID_TEMPLATE} variety={TableVariety.Surface}>
          <Table.Header>
            <Table.Row>
              {(['started', 'status', 'results'] as const).map((column) => (
                <Table.ColumnHeaderCell
                  justify={TableCellJustify.Start}
                  key={column}
                  label={formatMessage({ id: `${MESSAGE_PREFIX}.runs.col.${column}` })}
                />
              ))}
              <Table.ColumnHeaderCell
                label={formatMessage({ id: `${MESSAGE_PREFIX}.runs.col.actions` })}
              />
            </Table.Row>
          </Table.Header>

          <Table.Body>
            {runs.map((run) => (
              <RunRow
                key={run.id}
                onView={() => {
                  trackActionSelected(OnboardingDashboardAction.ViewCiConfigurationRun);
                  openRun(run.id);
                }}
                run={run}
              />
            ))}
          </Table.Body>
        </Table>
      </Card.Body>
    </Card>
  );
}

interface RowProps {
  onView: () => void;
  run: CiConfigurationRun;
}

function RunRow({ onView, run }: Readonly<RowProps>) {
  const { formatDate, formatMessage } = useIntl();
  const { counts } = run;

  const results = [
    run.dryRun
      ? formatMessage({ id: `${MESSAGE_PREFIX}.run.count.would_open` }, { count: counts.wouldOpen })
      : formatMessage({ id: `${MESSAGE_PREFIX}.run.count.opened` }, { count: counts.opened }),
    formatMessage({ id: `${MESSAGE_PREFIX}.run.count.skipped` }, { count: counts.skipped }),
    formatMessage({ id: `${MESSAGE_PREFIX}.run.count.failed` }, { count: counts.failed }),
  ].join(', ');

  return (
    <Table.Row>
      <Table.Cell className="sw:justify-start">
        {formatDate(run.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
      </Table.Cell>

      <Table.Cell className="sw:justify-start sw:gap-2">
        <Badge variety={RUN_STATUS_BADGE_VARIETIES[run.status]}>
          {formatMessage({ id: RUN_STATUS_LABEL_KEYS[run.status] })}
        </Badge>

        {run.dryRun && (
          <Text isSubtle>{formatMessage({ id: `${MESSAGE_PREFIX}.runs.dry_run` })}</Text>
        )}
      </Table.Cell>

      <Table.Cell className="sw:justify-start">{results}</Table.Cell>

      <Table.Cell>
        <Button onClick={onView}>{formatMessage({ id: `${MESSAGE_PREFIX}.runs.view` })}</Button>
      </Table.Cell>
    </Table.Row>
  );
}
