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
  FormFieldWidth,
  Label,
  LinkStandalone,
  LoadingContainer,
  Pagination,
  Select,
  Table,
  TableVariety,
  Text,
  TextSize,
} from '@sonarsource/echoes-react';
import { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { getProjectCiConfigurationUrl } from '~adapters/helpers/onboarding-actions';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import {
  CI_CONFIGURATION_POLL_INTERVAL_MS,
  isTerminalCiConfigurationRunStatus,
} from '~shared/helpers/ci-configuration';
import { useCiConfigurationRunItemsQuery } from '~shared/queries/ci-configuration';
import {
  CiConfigurationItemStatus,
  CiConfigurationProvider,
  CiConfigurationRun,
  CiConfigurationRunItem,
  CiConfigurationSkipReason,
} from '~shared/types/ci-configuration';
import { OnboardingDashboardFilter } from '~shared/types/onboarding-dashboard-telemetry';
import { ProjectsTableEmptyRow } from '../projects/ProjectsTableEmptyRow';
import { ProjectsTableRowsSkeleton } from '../projects/ProjectsTableRowsSkeleton';
import { RepositoryCell } from '../projects/RepositoryCell';
import { useOnboardingDashboardTracking } from '../telemetry/OnboardingDashboardTelemetry';
import { getCiProviderPlatform } from './ciConfigurationEligibility';
import {
  CI_RUN_RESULTS_FILTER_LABEL_KEYS,
  CI_RUN_RESULTS_FILTER_STATUSES,
  CiRunResultsFilter,
  getCiProviderMessageKey,
  ITEM_STATUS_BADGE_VARIETIES,
  ITEM_STATUS_LABEL_KEYS,
  SKIP_REASON_LABEL_KEYS,
  SKIP_REASONS_WITH_MANUAL_SETUP,
} from './ciConfigurationLabels';

const PAGE_SIZE = 25;
const COLUMN_COUNT = 3;
const FILTER_ID = 'ci-configuration-run-results-filter';
const GRID_TEMPLATE = 'minmax(220px, 2fr) minmax(110px, 1fr) minmax(260px, 3fr)';
const MESSAGE_PREFIX = 'onboarding_dashboard.ci_configuration';

interface Props {
  run: CiConfigurationRun;
}

/** The per-repository outcome of a run, narrowed by status and following the run until it ends. */
export function CiConfigurationRunResults({ run }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const { trackFilterChanged } = useOnboardingDashboardTracking();
  const [filter, setFilter] = useState(CiRunResultsFilter.All);
  const [pageIndex, setPageIndex] = useState(1);

  const organizationKey = useOnboardingOrganizationKey();
  const { data, isLoading } = useCiConfigurationRunItemsQuery(
    {
      organizationKey,
      pageIndex,
      pageSize: PAGE_SIZE,
      runId: run.id,
      status: CI_RUN_RESULTS_FILTER_STATUSES[filter],
    },
    {
      refetchInterval: isTerminalCiConfigurationRunStatus(run.status)
        ? false
        : CI_CONFIGURATION_POLL_INTERVAL_MS,
    },
  );

  const filterOptions = useMemo(
    () =>
      [
        CiRunResultsFilter.All,
        CiRunResultsFilter.InProgress,
        run.dryRun ? CiRunResultsFilter.WouldOpen : CiRunResultsFilter.Opened,
        CiRunResultsFilter.Skipped,
        CiRunResultsFilter.Failed,
      ].map((value) => ({
        label: formatMessage({ id: CI_RUN_RESULTS_FILTER_LABEL_KEYS[value] }),
        value,
      })),
    [formatMessage, run.dryRun],
  );

  const items = data?.items ?? [];
  const total = data?.page.total ?? 0;
  const totalPages = data === undefined ? 0 : Math.ceil(data.page.total / data.page.pageSize);

  return (
    <LoadingContainer isLoading={isLoading} loadingMessage={formatMessage({ id: 'loading' })}>
      <div className="sw:flex sw:flex-col sw:gap-4">
        <div className="sw:flex sw:w-full sw:items-center sw:justify-between">
          <div className="sw:flex sw:items-center sw:gap-2">
            <Label htmlFor={FILTER_ID}>
              {formatMessage({ id: `${MESSAGE_PREFIX}.run.filter.label` })}
            </Label>

            <Select
              data={filterOptions}
              hasDropdownAutoWidth
              id={FILTER_ID}
              isNotClearable
              onChange={(value) => {
                const option = filterOptions.find((candidate) => candidate.value === value);

                if (option !== undefined) {
                  trackFilterChanged(
                    OnboardingDashboardFilter.CiConfigurationItemStatus,
                    option.value,
                  );
                  setFilter(option.value);
                  setPageIndex(1);
                }
              }}
              value={filter}
              width={FormFieldWidth.Small}
            />
          </div>

          <Text as="span" isSubtle size={TextSize.Small}>
            {formatMessage(
              { id: 'onboarding_dashboard.table.results_size' },
              { size: items.length, total },
            )}
          </Text>
        </div>

        <Table
          ariaLabel={formatMessage({ id: `${MESSAGE_PREFIX}.run.table.title` })}
          className="sw:max-h-80 sw:overflow-y-auto sw:content-start"
          gridTemplate={GRID_TEMPLATE}
          variety={TableVariety.Surface}
        >
          <Table.Header>
            <Table.Row>
              {(['repository', 'status', 'details'] as const).map((column) => (
                <Table.ColumnHeaderCell
                  className="sw:sticky sw:top-0 sw:z-normal"
                  key={column}
                  label={formatMessage({ id: `${MESSAGE_PREFIX}.run.col.${column}` })}
                />
              ))}
            </Table.Row>
          </Table.Header>

          <Table.Body>
            {isLoading && <ProjectsTableRowsSkeleton columns={COLUMN_COUNT} rows={5} />}

            {!isLoading && items.length === 0 && <ProjectsTableEmptyRow columns={COLUMN_COUNT} />}

            {!isLoading &&
              items.map((item) => (
                <RunItemRow item={item} key={item.repository} provider={run.provider} />
              ))}
          </Table.Body>
        </Table>

        {totalPages > 1 && (
          <div className="sw:flex sw:shrink-0 sw:justify-center">
            <Pagination onChange={setPageIndex} page={pageIndex} totalPages={totalPages} />
          </div>
        )}
      </div>
    </LoadingContainer>
  );
}

interface RowProps {
  item: CiConfigurationRunItem;
  provider: CiConfigurationProvider;
}

function RunItemRow({ item, provider }: Readonly<RowProps>) {
  const { formatMessage } = useIntl();

  return (
    <Table.Row>
      <Table.Cell className="sw:justify-start">
        <RepositoryCell
          alm={getCiProviderPlatform(provider)}
          name={item.repository}
          subtitle={item.projectKey ?? undefined}
        />
      </Table.Cell>

      <Table.CellBadge variety={ITEM_STATUS_BADGE_VARIETIES[item.status]}>
        {formatMessage({ id: ITEM_STATUS_LABEL_KEYS[item.status] })}
      </Table.CellBadge>

      <Table.Cell className="sw:justify-start">
        <RunItemDetails item={item} provider={provider} />
      </Table.Cell>
    </Table.Row>
  );
}

/** Only web URLs are linked: the address comes from the platform, not from this page. */
function isWebUrl(url: string) {
  return /^https?:\/\//i.test(url);
}

function RunItemDetails({ item, provider }: Readonly<RowProps>) {
  const { formatMessage } = useIntl();
  const { status } = item;
  const error = item.error ?? null;
  const mergeRequestUrl = item.mergeRequestUrl ?? null;
  const projectKey = item.projectKey ?? null;
  const skipReason = item.skipReason ?? null;

  const isCancelled = status === CiConfigurationItemStatus.Skipped && skipReason === null;
  const canSetUpManually =
    projectKey !== null &&
    (status === CiConfigurationItemStatus.Failed ||
      (skipReason !== null && SKIP_REASONS_WITH_MANUAL_SETUP.has(skipReason)));

  return (
    <div className="sw:flex sw:flex-col sw:gap-1">
      {mergeRequestUrl !== null && isWebUrl(mergeRequestUrl) && (
        <LinkStandalone enableOpenInNewTab to={mergeRequestUrl}>
          {formatMessage({
            id: getCiProviderMessageKey(`${MESSAGE_PREFIX}.item.merge_request`, provider),
          })}
        </LinkStandalone>
      )}

      {status === CiConfigurationItemStatus.WouldOpen && (
        <Text>
          {formatMessage({
            id: getCiProviderMessageKey(`${MESSAGE_PREFIX}.item.would_open`, provider),
          })}
        </Text>
      )}

      {status === CiConfigurationItemStatus.Skipped && (
        <Text>{formatMessage({ id: getSkipMessageKey(skipReason, provider) })}</Text>
      )}

      {!isCancelled && error !== null && <Text>{error}</Text>}

      {canSetUpManually && (
        <LinkStandalone enableOpenInNewTab to={getProjectCiConfigurationUrl(projectKey)}>
          {formatMessage({ id: `${MESSAGE_PREFIX}.item.set_up_manually` })}
        </LinkStandalone>
      )}
    </div>
  );
}

/** A skip without a reason is a cancellation; a reason this page lacks gets a plain message. */
function getSkipMessageKey(
  skipReason: CiConfigurationSkipReason | null,
  provider: CiConfigurationProvider,
) {
  if (skipReason === null) {
    return `${MESSAGE_PREFIX}.item.cancelled`;
  }

  const key = SKIP_REASON_LABEL_KEYS[skipReason];

  if (key === undefined) {
    return `${MESSAGE_PREFIX}.skip.unknown`;
  }

  return skipReason === CiConfigurationSkipReason.MrAlreadyOpen
    ? getCiProviderMessageKey(key, provider)
    : key;
}
