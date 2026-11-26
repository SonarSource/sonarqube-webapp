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

import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import {
  cancelCiConfigurationRun,
  CiConfigurationRunItemsQuery,
  CiConfigurationRunsQuery,
  CiConfigurationScope,
  CiConfigurationStatusQuery,
  createCiConfigurationRun,
  getCiConfigurationCapabilities,
  getCiConfigurationRun,
  getCiConfigurationRunItems,
  getCiConfigurationRuns,
  getCiConfigurationStatus,
} from '../api/ci-configuration';
import {
  CI_CONFIGURATION_POLL_INTERVAL_MS,
  CI_CONFIGURATION_STATUS_MAX_PROJECTS,
  isTerminalCiConfigurationRunStatus,
} from '../helpers/ci-configuration';
import { CreateCiConfigurationRunRequest } from '../types/ci-configuration';
import { HttpStatus } from '../types/request';
import { createQueryHook, StaleTime } from './common';

const CI_CONFIGURATION_QUERY_KEY = 'ci-configuration';

function isNotFoundError(error: unknown) {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;

  return status === HttpStatus.NotFound;
}

/**
 * One run, polled until it reaches a terminal status. Polling also stops once the run is known not
 * to exist any more (a restart of the server drops runs), instead of asking again forever.
 */
export const ciConfigurationRunQueryOptions = ({
  organizationKey,
  runId,
}: CiConfigurationScope & { runId: string }) =>
  queryOptions({
    queryKey: [CI_CONFIGURATION_QUERY_KEY, 'run', runId, organizationKey],
    queryFn: () => getCiConfigurationRun(runId, { organizationKey }),
    staleTime: StaleTime.LIVE,
    retry: false,
    refetchInterval: ({ state }) => {
      if (state.data !== undefined && isTerminalCiConfigurationRunStatus(state.data.status)) {
        return false;
      }

      return isNotFoundError(state.error) ? false : CI_CONFIGURATION_POLL_INTERVAL_MS;
    },
  });

export const useCiConfigurationRunQuery = createQueryHook(ciConfigurationRunQueryOptions);

/**
 * One page of the per-project results of a run. Callers pass `refetchInterval` while the run is
 * still going, so the table follows it without a second source of truth about the run status.
 */
export const ciConfigurationRunItemsQueryOptions = ({
  runId,
  ...params
}: CiConfigurationRunItemsQuery & { runId: string }) =>
  queryOptions({
    queryKey: [CI_CONFIGURATION_QUERY_KEY, 'run', runId, 'items', params],
    queryFn: () => getCiConfigurationRunItems(runId, params),
    placeholderData: keepPreviousData,
    staleTime: StaleTime.LIVE,
    retry: false,
  });

export const useCiConfigurationRunItemsQuery = createQueryHook(ciConfigurationRunItemsQueryOptions);

/** The latest runs, newest first. */
export const ciConfigurationRunsQueryOptions = (params: CiConfigurationRunsQuery) =>
  queryOptions({
    queryKey: [CI_CONFIGURATION_QUERY_KEY, 'runs', params],
    queryFn: () => getCiConfigurationRuns(params),
    staleTime: StaleTime.SHORT,
  });

export const useCiConfigurationRunsQuery = createQueryHook(ciConfigurationRunsQueryOptions);

/**
 * What the server offers for this scope. A failure, a 404 included, leaves the data undefined and
 * callers treat it as everything being off, so the query is not retried.
 */
export const ciConfigurationCapabilitiesQueryOptions = ({
  organizationKey,
}: CiConfigurationScope) =>
  queryOptions({
    queryKey: [CI_CONFIGURATION_QUERY_KEY, 'capabilities', organizationKey],
    queryFn: () => getCiConfigurationCapabilities({ organizationKey }),
    staleTime: StaleTime.LONG,
    retry: false,
  });

export const useCiConfigurationCapabilitiesQuery = createQueryHook(
  ciConfigurationCapabilitiesQueryOptions,
);

/**
 * The merge request state of the given projects, for the page of a table. The keys are
 * deduplicated, sorted and capped, so the same page always hits the same cache entry. A failure is
 * left undefined and silent: the table then shows no state.
 */
export const ciConfigurationStatusQueryOptions = ({
  organizationKey,
  projectKeys,
}: CiConfigurationStatusQuery) => {
  const sortedKeys = [...new Set(projectKeys)]
    .sort((a, b) => a.localeCompare(b))
    .slice(0, CI_CONFIGURATION_STATUS_MAX_PROJECTS);

  return queryOptions({
    queryKey: [CI_CONFIGURATION_QUERY_KEY, 'status', organizationKey, sortedKeys],
    queryFn: () => getCiConfigurationStatus({ organizationKey, projectKeys: sortedKeys }),
    enabled: sortedKeys.length > 0,
    staleTime: StaleTime.SHORT,
    retry: false,
  });
};

export const useCiConfigurationStatusQuery = createQueryHook(ciConfigurationStatusQueryOptions);

/**
 * The request carries the GitLab token, which the mutation cache would otherwise keep with the
 * variables of the call. `gcTime: 0` drops them as soon as nobody observes the mutation, and
 * callers `reset()` it once it settles.
 */
export function useCreateCiConfigurationRunMutation({
  organizationKey,
}: CiConfigurationScope = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    gcTime: 0,
    mutationFn: (data: CreateCiConfigurationRunRequest) =>
      createCiConfigurationRun(data, { organizationKey }),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: [CI_CONFIGURATION_QUERY_KEY, 'runs'] }),
  });
}

export function useCancelCiConfigurationRunMutation({
  organizationKey,
}: CiConfigurationScope = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (runId: string) => cancelCiConfigurationRun(runId, { organizationKey }),
    onSuccess: async (_, runId) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [CI_CONFIGURATION_QUERY_KEY, 'run', runId] }),
        queryClient.invalidateQueries({ queryKey: [CI_CONFIGURATION_QUERY_KEY, 'runs'] }),
      ]),
  });
}

/**
 * Refetches the results of a run, the list of runs and the merge request state of the projects,
 * e.g. once the run settles and the last merge requests have been opened.
 */
export function useInvalidateCiConfigurationRunItems() {
  const queryClient = useQueryClient();

  return useCallback(
    async (runId: string) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: [CI_CONFIGURATION_QUERY_KEY, 'run', runId, 'items'],
        }),
        queryClient.invalidateQueries({ queryKey: [CI_CONFIGURATION_QUERY_KEY, 'runs'] }),
        queryClient.invalidateQueries({ queryKey: [CI_CONFIGURATION_QUERY_KEY, 'status'] }),
      ]),
    [queryClient],
  );
}
