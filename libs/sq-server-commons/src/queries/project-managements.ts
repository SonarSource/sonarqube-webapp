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

import { infiniteQueryOptions, useQueries, UseQueryResult } from '@tanstack/react-query';
import { chunk } from 'lodash';
import {
  createInfiniteQueryHook,
  getNextPagingParam,
  getPreviousPagingParam,
  StaleTime,
} from '~shared/queries/common';
import { ComponentQualifier } from '~shared/types/component';
import { getComponents, Project } from '../api/project-management';

/**
 * Page size of the project pickers. It also caps each key lookup, well below the 1,000 keys and
 * 500 results per page that `api/projects/search` accepts.
 */
export const PROJECT_PICKER_PAGE_SIZE = 100;
const PROJECTS_QUERY_KEY = 'project-search';

export const useSearchProjectsInfiniteQuery = createInfiniteQueryHook((params: { q?: string }) =>
  infiniteQueryOptions({
    queryKey: [PROJECTS_QUERY_KEY, 'search', params] as const,
    queryFn: ({ pageParam }) =>
      getComponents({
        ...params,
        p: pageParam,
        ps: PROJECT_PICKER_PAGE_SIZE,
        qualifiers: ComponentQualifier.Project,
      }),
    getNextPageParam: getNextPagingParam,
    getPreviousPageParam: getPreviousPagingParam,
    initialPageParam: 1,
    staleTime: StaleTime.LIVE,
  }),
);

function combineProjectLookups(results: UseQueryResult<Project[]>[]) {
  const firstUnsettledIndex = results.findIndex((result) => result.isLoading || result.isError);

  return {
    data: results.flatMap((result) => result.data ?? []),
    isError: results.some((result) => result.isError),
    isLoading: results.some((result) => result.isLoading),
    // Lets callers show only the keys whose lookup has succeeded, so that they never show a key
    // without its name, which looks like a key with no project.
    settledChunkCount: firstUnsettledIndex === -1 ? results.length : firstUnsettledIndex,
  };
}

/**
 * Looks projects up by key, one request per {@link PROJECT_PICKER_PAGE_SIZE} keys. A key with no
 * project on the instance is simply absent from `data`. Callers should pass a memoized `keys`.
 */
export function useProjectsByKeysQueries(keys: string[]) {
  return useQueries({
    queries: chunk(keys, PROJECT_PICKER_PAGE_SIZE).map((keysChunk) => ({
      queryKey: [PROJECTS_QUERY_KEY, 'by-keys', keysChunk] as const,
      queryFn: () =>
        getComponents({
          projectKeys: keysChunk.join(','),
          ps: keysChunk.length,
          qualifiers: ComponentQualifier.Project,
        }).then(({ components }) => components),
      staleTime: StaleTime.LIVE,
    })),
    combine: combineProjectLookups,
  });
}
