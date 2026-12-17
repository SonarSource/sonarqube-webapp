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

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useProjectsSearchConfig } from '~adapters/helpers/projects-search';
import { getNextPagingParam, getPreviousPagingParam, StaleTime } from '~shared/queries/common';
import { RequestData } from '~shared/types/request';
import { RawQuery } from '~shared/types/router';
import { searchProjects } from '../api/projects';
import { buildSearchProjectsData } from '../filters/search-filter';

type SearchProjectsQueryOptions = { enabled?: boolean; refetchOnMount?: boolean | 'always' };

// Same keys as the products' project queries, so that their cache updates (e.g. favorites) apply
const PROJECTS_LIST_KEY = ['project', 'list'] as const;
const PROJECT_DETAILS_KEY = ['project', 'details'] as const;

/**
 * Searches projects with already built `api/components/search_projects` parameters (`filter`,
 * `facets`, sorting...). Use `convertFiltersToSearchConditions` to build the filter.
 */
export function useSearchProjectsQuery<TComponent extends { key: string }>(
  data: RequestData,
  options: SearchProjectsQueryOptions = {},
) {
  const queryClient = useQueryClient();

  return useInfiniteQuery({
    queryKey: [...PROJECTS_LIST_KEY, data],
    queryFn: ({ pageParam }) =>
      searchProjects<TComponent>({ ...data, p: pageParam }).then((response) => {
        response.components.forEach((project) => {
          queryClient.setQueryData([...PROJECT_DETAILS_KEY, project.key], {
            components: [project],
          });
        });
        return response;
      }),
    staleTime: StaleTime.LONG,
    getNextPageParam: getNextPagingParam,
    getPreviousPageParam: getPreviousPagingParam,
    initialPageParam: 1,
    ...options,
  });
}

/**
 * Searches the projects matching the URL query (filters, search and sort) of the projects list.
 */
export function useProjectsListQuery<TComponent extends { key: string }>(
  { isFavorite, query }: { isFavorite: boolean; query: RawQuery },
  options: SearchProjectsQueryOptions = {},
) {
  const config = useProjectsSearchConfig({ isLeakView: query.view === 'leak' });

  return useSearchProjectsQuery<TComponent>(
    buildSearchProjectsData({ config, isFavorite, query }),
    options,
  );
}
