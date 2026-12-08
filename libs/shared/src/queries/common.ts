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
  InfiniteData,
  QueryClient,
  QueryKey,
  UseInfiniteQueryOptions,
  UseInfiniteQueryResult,
  UseQueryOptions,
  UndefinedInitialDataOptions,
  UseQueryResult,
  UseSuspenseQueryOptions,
  UseSuspenseQueryResult,
  useInfiniteQuery,
  useQuery,
  queryOptions,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { omit } from 'lodash';
import { ReactElement, useEffect } from 'react';
import { reportError } from '~adapters/helpers/report-error';
import { isDefined } from '../helpers/types';
import { Paging } from '../types/paging';

export enum StaleTime {
  /** Use it when the data doesn't change during the user's session or the data doesn't need to be update-to-date in the UI. */
  // eslint-disable-next-line @typescript-eslint/prefer-literal-enum-member
  NEVER = Infinity,
  /** Use it when the data can change at any time because of user interactions or background tasks, and it's critical to reflect it live in the UI. */
  LIVE = 0,
  /** Use it when the data changes often and you want to be able to see it refreshed quickly but it's critical to see it live. */
  SHORT = 10000,
  /** Use it when the data rarely changes, anything bigger than 60s doesn't change much in term of network load or UX. */
  LONG = 60000,
  /** Use it for ambiguous cases where you can't decide between {@link StaleTime.SHORT} or {@link StaleTime.LONG}. It should rarely be used. */
  MEDIUM = 30000,
}

type QueryHook<TData, TArgs extends any[]> = (...args: TArgs) => UseQueryResult<TData>;

interface Props<TData, TArgs extends any[]> {
  args?: TArgs;
  children: (value: UseQueryResult<TData>) => ReactElement<any> | null;
  query: QueryHook<TData, TArgs>;
}

export default function UseQuery<TData, TArgs extends any[]>(props: Props<TData, TArgs>) {
  const { query, args = [] as unknown as TArgs } = props;

  return props.children(query(...args));
}

const isFnWithoutParams = <T>(fn: ((data: any) => T) | (() => T)): fn is () => T => fn.length === 0;

type SuspenseQueryOptions = { isSuspense?: boolean };

type ResultType<TOptions extends SuspenseQueryOptions, TError, SelectType> = TOptions extends {
  isSuspense: true;
}
  ? UseSuspenseQueryResult<SelectType, TError>
  : UseQueryResult<SelectType, TError>;

type QueryOptionsType<
  TQueryData,
  TError,
  SelectType,
  TQueryKey extends QueryKey,
  TOptions extends SuspenseQueryOptions = {},
> = TOptions extends {
  isSuspense: true;
}
  ? Omit<
      UseSuspenseQueryOptions<TQueryData, TError, SelectType, TQueryKey>,
      'queryKey' | 'queryFn'
    > & { isSuspense: true }
  : TOptions extends { isSuspense: false }
    ? Omit<UseQueryOptions<TQueryData, TError, SelectType, TQueryKey>, 'queryKey' | 'queryFn'> & {
        isSuspense: false;
      }
    : Omit<UseQueryOptions<TQueryData, TError, SelectType, TQueryKey>, 'queryKey' | 'queryFn'> &
        TOptions;

type RequireDefinedEnabled<TPassedOptions> = 'enabled' extends keyof TPassedOptions
  ? {} extends Pick<TPassedOptions, 'enabled'>
    ? unknown
    : undefined extends TPassedOptions['enabled']
      ? { enabled: Exclude<TPassedOptions['enabled'], undefined> }
      : unknown
  : unknown;

type RejectUnknownKeys<TPassedOptions, TKnownOptions> = {
  [K in Exclude<keyof TPassedOptions, keyof TKnownOptions>]: never;
};

/**
 * `enabled: undefined` means enabled in react-query, so a present `enabled` must not include
 * `undefined`. `TPassedOptions` only exists to infer the options type the caller passed, and
 * `RejectUnknownKeys` restores the excess property check that inferring it disables.
 */
export type QueryHookOptionsType<
  TQueryData,
  TError,
  SelectType,
  TQueryKey extends QueryKey,
  TOptions extends SuspenseQueryOptions = {},
  TPassedOptions = unknown,
> = QueryOptionsType<TQueryData, TError, SelectType, TQueryKey, TOptions> &
  TPassedOptions &
  NoInfer<
    RequireDefinedEnabled<TPassedOptions> &
      RejectUnknownKeys<
        TPassedOptions,
        QueryOptionsType<TQueryData, TError, SelectType, TQueryKey, TOptions>
      >
  >;

export function createQueryOptions<TParams, TQueryData>(
  definition: (
    params: TParams,
  ) => Omit<UndefinedInitialDataOptions<TQueryData>, 'select' | 'initialData'>,
) {
  return <TData = TQueryData>(
    params: TParams,
    options?: Omit<UndefinedInitialDataOptions<TQueryData, Error, TData>, 'queryKey' | 'queryFn'>,
  ) => {
    const merged = { ...definition(params), ...options };
    return queryOptions<TQueryData, Error, TData>(merged);
  };
}

export function createQueryHook<
  T = unknown,
  TQueryData = unknown,
  TError = Error,
  TData = TQueryData,
  TQueryKey extends QueryKey = QueryKey,
>(
  fn:
    | ((
        data: T,
      ) =>
        | UseQueryOptions<TQueryData, TError, TData, TQueryKey>
        | UseSuspenseQueryOptions<TQueryData, TError, TData, TQueryKey>)
    | (() =>
        | UseQueryOptions<TQueryData, TError, TData, TQueryKey>
        | UseSuspenseQueryOptions<TQueryData, TError, TData, TQueryKey>),
): unknown extends T
  ? <
      TOptions extends SuspenseQueryOptions = SuspenseQueryOptions,
      SelectType = TData,
      TPassedOptions = unknown,
    >(
      options?: QueryHookOptionsType<
        TQueryData,
        TError,
        SelectType,
        TQueryKey,
        TOptions,
        TPassedOptions
      >,
    ) => ResultType<TOptions, TError, SelectType>
  : <
      TOptions extends SuspenseQueryOptions = SuspenseQueryOptions,
      SelectType = TData,
      TPassedOptions = unknown,
    >(
      data: T,
      options?: QueryHookOptionsType<
        TQueryData,
        TError,
        SelectType,
        TQueryKey,
        TOptions,
        TPassedOptions
      >,
    ) => ResultType<TOptions, TError, SelectType>;

export function createQueryHook(
  fn:
    | ((data: unknown) => UseQueryOptions | UseSuspenseQueryOptions)
    | (() => UseQueryOptions | UseSuspenseQueryOptions),
) {
  if (isFnWithoutParams(fn)) {
    return (
      options?: QueryOptionsType<unknown, Error, unknown, QueryKey, SuspenseQueryOptions>,
    ) => {
      const queryFnOptions = fn();
      return useGetQuery(queryFnOptions, options);
    };
  }

  return (
    data: unknown,
    options?: QueryOptionsType<unknown, Error, unknown, QueryKey, SuspenseQueryOptions>,
  ) => {
    const queryFnOptions = fn(data);
    return useGetQuery(queryFnOptions, options);
  };
}

function useGetQuery(
  queryFnOptions:
    | UseQueryOptions<unknown, Error, unknown, QueryKey>
    | UseSuspenseQueryOptions<unknown, Error, unknown, QueryKey>,
  options?: QueryOptionsType<unknown, Error, unknown, QueryKey, SuspenseQueryOptions>,
) {
  const queryClient = useQueryClient();
  const queryOptions = { ...queryFnOptions, ...omit(options, 'isSuspense') };

  if (!options?.isSuspense) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useQuery(queryOptions);
  }

  validateSuspenseUsage(queryFnOptions.queryKey, queryClient);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSuspenseQuery(queryOptions);
}

const SUSPENDED_QUERY_ERROR_MESSAGE = 'Suspense query threw an error, no initial data for key';

/**
 * Validate that the query data is available when using suspense queries.
 * Otherwise log and report to sentry.
 */
function validateSuspenseUsage(queryKey: QueryKey, queryClient: QueryClient) {
  const queryData = queryClient.getQueryData<unknown>(queryKey);

  if (!queryData) {
    const info = queryKey.join('/');

    reportError(SUSPENDED_QUERY_ERROR_MESSAGE, {
      extra: info,
    });
  }
}

type UseInfiniteQueryOptionsToOmit =
  | 'getNextPageParam'
  | 'getPreviousPageParam'
  | 'getNextPagingParam'
  | 'getPreviousPagingParam'
  | 'initialPageParam'
  | 'queryFn'
  | 'queryKey';

export function createInfiniteQueryHook<
  T = unknown,
  TQueryFnData = unknown,
  TError = Error,
  TData = InfiniteData<TQueryFnData>,
  TQueryData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
  TPageParam = unknown,
>(
  fn:
    | ((
        data: T,
      ) => UseInfiniteQueryOptions<TQueryFnData, TError, TData, TQueryData, TQueryKey, TPageParam>)
    | (() => UseInfiniteQueryOptions<
        TQueryFnData,
        TError,
        TData,
        TQueryData,
        TQueryKey,
        TPageParam
      >),
): unknown extends T
  ? <SelectType = TData>(
      options?: Omit<
        UseInfiniteQueryOptions<
          TQueryFnData,
          TError,
          SelectType,
          TQueryData,
          TQueryKey,
          TPageParam
        >,
        UseInfiniteQueryOptionsToOmit
      >,
    ) => UseInfiniteQueryResult<SelectType, TError>
  : <SelectType = TData>(
      data: T,
      options?: Omit<
        UseInfiniteQueryOptions<
          TQueryFnData,
          TError,
          SelectType,
          TQueryData,
          TQueryKey,
          TPageParam
        >,
        UseInfiniteQueryOptionsToOmit
      >,
    ) => UseInfiniteQueryResult<SelectType, TError>;

export function createInfiniteQueryHook(
  fn: ((data?: any) => UseInfiniteQueryOptions) | (() => UseInfiniteQueryOptions),
) {
  if (isFnWithoutParams(fn)) {
    return (options?: Omit<UseInfiniteQueryOptions, UseInfiniteQueryOptionsToOmit>) =>
      useInfiniteQuery({ ...fn(), ...options });
  }

  return (data: any, options?: Omit<UseInfiniteQueryOptions, UseInfiniteQueryOptionsToOmit>) =>
    useInfiniteQuery({ ...fn(data), ...options });
}

export const mapReactQueryResult = <T, R>(
  res: UseQueryResult<T>,
  mapper: (data: T) => R,
): UseQueryResult<R> => {
  return {
    ...res,
    refetch: (...args: Parameters<typeof res.refetch>) =>
      res.refetch(...args).then((val) => mapReactQueryResult(val, mapper)),
    data: isDefined(res.data) ? mapper(res.data) : res.data,
  } as UseQueryResult<R>;
};

export const getNextPageParam = <T extends { page: Paging }>(params: T) =>
  params.page.total <= params.page.pageIndex * params.page.pageSize
    ? undefined
    : params.page.pageIndex + 1;

export const getPreviousPageParam = <T extends { page: Paging }>(params: T) =>
  params.page.pageIndex === 1 ? undefined : params.page.pageIndex - 1;

export const getNextPagingParam = <T extends { paging: Paging }>(params: T) =>
  params.paging.total <= params.paging.pageIndex * params.paging.pageSize
    ? undefined
    : params.paging.pageIndex + 1;

export const getPreviousPagingParam = <T extends { paging: Paging }>(params: T) =>
  params.paging.pageIndex === 1 ? undefined : params.paging.pageIndex - 1;

const MAX_FETCHED_PAGES = 50;

/** Whether {@link useFetchAllPages} stops fetching once this many pages have been fetched. */
export function hasReachedPageLimit(fetchedPages: number) {
  return fetchedPages >= MAX_FETCHED_PAGES;
}
const TRUNCATED_ERROR_MESSAGE = 'Stopped fetching pages before draining the query';

type DrainableQuery = Pick<
  UseInfiniteQueryResult,
  'fetchNextPage' | 'hasNextPage' | 'isFetchNextPageError' | 'isFetchingNextPage'
>;

/**
 * Fetches the remaining pages of an infinite query, one after the other, for endpoints where all
 * the data is needed and no UI drives the pagination.
 *
 * `query` is returned as-is and is *not* fully loaded on first render: the pages are fetched from
 * an effect, so `data` starts with the first page and grows. Callers that can't render partial
 * data must gate on `hasNextPage` / `isFetching`.
 *
 * Stops early, and reports it, in two cases — neither is expected in normal operation:
 * a page request failed (the query client gives up on 4xx, so without this guard the effect would
 * re-fire forever), or {@link MAX_FETCHED_PAGES} pages have been fetched.
 *
 * @param queryKey the key of `query`. Needed to count the fetched pages from the cache: a local
 * counter wouldn't reset when a caller re-keys the query without unmounting, which both
 * feature-architecture call sites do on navigation (they key on `projectId`).
 */
export function useFetchAllPages<T extends DrainableQuery>(query: T, queryKey: QueryKey): T {
  const queryClient = useQueryClient();
  const { fetchNextPage, hasNextPage, isFetchNextPageError, isFetchingNextPage } = query;

  const fetchedPages = queryClient.getQueryData<InfiniteData<unknown>>(queryKey)?.pages.length ?? 0;
  const reachedPageLimit = hasReachedPageLimit(fetchedPages);
  const stoppedEarly = hasNextPage && (isFetchNextPageError || reachedPageLimit);
  const queryKeyLabel = queryKey.join('/');

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError && !reachedPageLimit) {
      void fetchNextPage();
    }
    // `fetchedPages` must stay a dep: it's what actually changes each time a page lands. A fast
    // (or mocked) response can resolve before `isFetchingNextPage` ever renders as `true`, so its
    // false-to-false transition alone wouldn't re-trigger this effect for the next page.
  }, [
    fetchNextPage,
    fetchedPages,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    reachedPageLimit,
  ]);

  useEffect(() => {
    if (stoppedEarly) {
      reportError(TRUNCATED_ERROR_MESSAGE, {
        extra: {
          fetchedPages,
          queryKey: queryKeyLabel,
          reason: isFetchNextPageError ? 'page-error' : 'page-limit',
        },
      });
    }
  }, [fetchedPages, isFetchNextPageError, queryKeyLabel, stoppedEarly]);

  return query;
}
