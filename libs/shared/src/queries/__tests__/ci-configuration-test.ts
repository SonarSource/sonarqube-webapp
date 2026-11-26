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

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { createElement, PropsWithChildren } from 'react';
import { CI_CONFIGURATION_POLL_INTERVAL_MS } from '../../helpers/ci-configuration';
import { CiConfigurationRun, CiConfigurationRunStatus } from '../../types/ci-configuration';
import { HttpStatus } from '../../types/request';
import {
  ciConfigurationCapabilitiesQueryOptions,
  ciConfigurationRunQueryOptions,
  ciConfigurationStatusQueryOptions,
  useInvalidateCiConfigurationRunItems,
} from '../ci-configuration';

type RefetchInterval = (query: {
  state: { data: Pick<CiConfigurationRun, 'status'> | undefined; error: unknown };
}) => number | false | undefined;

function getRefetchInterval(
  data: Pick<CiConfigurationRun, 'status'> | undefined,
  error: unknown = null,
) {
  const { refetchInterval } = ciConfigurationRunQueryOptions({
    organizationKey: 'my-org',
    runId: 'run-1',
  });

  return (refetchInterval as RefetchInterval)({ state: { data, error } });
}

describe('run polling', () => {
  it.each([CiConfigurationRunStatus.Queued, CiConfigurationRunStatus.Running])(
    'goes on while the run is %s',
    (status) => {
      expect(getRefetchInterval({ status })).toBe(CI_CONFIGURATION_POLL_INTERVAL_MS);
    },
  );

  it.each([
    CiConfigurationRunStatus.Completed,
    CiConfigurationRunStatus.Failed,
    CiConfigurationRunStatus.Cancelled,
  ])('stops once the run is %s', (status) => {
    expect(getRefetchInterval({ status })).toBe(false);
  });

  it('goes on before the first answer arrives', () => {
    expect(getRefetchInterval(undefined)).toBe(CI_CONFIGURATION_POLL_INTERVAL_MS);
  });

  it('stops once the run is known not to exist', () => {
    const error = { response: { status: HttpStatus.NotFound } };

    expect(getRefetchInterval(undefined, error)).toBe(false);
  });

  it('goes on after a failure that says nothing about the run', () => {
    const error = { response: { status: HttpStatus.ServiceUnavailable } };

    expect(getRefetchInterval(undefined, error)).toBe(CI_CONFIGURATION_POLL_INTERVAL_MS);
  });
});

describe('query keys', () => {
  it('tell the scopes apart', () => {
    expect(ciConfigurationCapabilitiesQueryOptions({ organizationKey: 'a' }).queryKey).not.toEqual(
      ciConfigurationCapabilitiesQueryOptions({ organizationKey: 'b' }).queryKey,
    );
    expect(
      ciConfigurationRunQueryOptions({ organizationKey: 'a', runId: 'run-1' }).queryKey,
    ).not.toEqual(
      ciConfigurationRunQueryOptions({ organizationKey: 'b', runId: 'run-1' }).queryKey,
    );
  });

  it('give the same status entry to the same projects whatever their order', () => {
    const first = ciConfigurationStatusQueryOptions({
      organizationKey: 'my-org',
      projectKeys: ['b', 'a', 'b'],
    });
    const second = ciConfigurationStatusQueryOptions({
      organizationKey: 'my-org',
      projectKeys: ['a', 'b'],
    });

    expect(first.queryKey).toEqual(['ci-configuration', 'status', 'my-org', ['a', 'b']]);
    expect(first.queryKey).toEqual(second.queryKey);
  });

  it('caps the status lookup to 100 projects, and skips it without any', () => {
    const projectKeys = Array.from({ length: 120 }, (_, index) => `project-${index}`);
    const [, , , sortedKeys] = ciConfigurationStatusQueryOptions({ projectKeys }).queryKey;

    expect(sortedKeys).toHaveLength(100);
    expect(ciConfigurationStatusQueryOptions({ projectKeys: [] }).enabled).toBe(false);
  });
});

describe('useInvalidateCiConfigurationRunItems', () => {
  it('refreshes the results of the run, the list of runs and the status of the projects', async () => {
    // eslint-disable-next-line local-rules/no-query-client-imports
    const queryClient = new QueryClient();
    const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useInvalidateCiConfigurationRunItems(), {
      wrapper: ({ children }: PropsWithChildren) =>
        createElement(QueryClientProvider, { client: queryClient }, children),
    });

    await result.current('run-1');

    const queryKeys = invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey);
    expect(queryKeys).toEqual([
      ['ci-configuration', 'run', 'run-1', 'items'],
      ['ci-configuration', 'runs'],
      ['ci-configuration', 'status'],
    ]);
  });
});
