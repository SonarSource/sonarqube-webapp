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

import { toast } from '@sonarsource/echoes-react';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { createQueryHook, StaleTime } from '~shared/queries/common';
import { HttpStatus } from '~shared/types/request';
import {
  checkPersonalAccessTokenIsValid,
  setAlmPersonalAccessToken,
} from '../api/alm-integrations';
import { deleteProjectAlmBinding, getProjectAlmBinding } from '../api/alm-settings';
import { getDopSettings, updateBoundProject } from '../api/dop-translation';
import { AlmKeys, ProjectAlmBindingParams, ProjectAlmBindingResponse } from '../types/alm-settings';
import { useInvalidateValidateProjectAlmBindingQuery } from './alm-settings';

function useProjectKeyFromLocation() {
  const location = useLocation();
  // Permissions Templates page uses id in query for template id, so to avoid conflict and unwanted fetching we don't search for project there
  if (location.pathname.includes('permission_templates')) {
    return null;
  }
  const search = new URLSearchParams(location.search);
  const id = search.get('id');
  return id as string;
}

export const useProjectBindingQuery = createQueryHook((project?: string) => {
  const keyFromUrl = useProjectKeyFromLocation();

  const projectKey = project ?? keyFromUrl;

  return queryOptions({
    queryKey: ['devops_integration', projectKey ?? '_blank_', 'binding'],
    queryFn: ({ queryKey: [_, key] }) =>
      getProjectAlmBinding(key).catch((e: Response) => {
        if (e.status === HttpStatus.NotFound) {
          return null;
        }
        return e as unknown as ProjectAlmBindingResponse;
      }),
    staleTime: 60_000,
    enabled: projectKey !== null,
  });
});

export function useIsGitHubProjectQuery(project?: string) {
  return useProjectBindingQuery(project, {
    select: (data) => data?.alm === AlmKeys.GitHub,
  });
}

export function useIsGitLabProjectQuery(project?: string) {
  return useProjectBindingQuery(project, {
    select: (data) => data?.alm === AlmKeys.GitLab,
  });
}

export function useDeleteProjectAlmBindingMutation(project?: string) {
  const keyFromUrl = useProjectKeyFromLocation();
  const client = useQueryClient();
  const invalidateValidateProjectAlmBindingQuery = useInvalidateValidateProjectAlmBindingQuery();

  const key = project ?? keyFromUrl;
  return useMutation({
    mutationFn: () => {
      if (key === null) {
        throw new Error('No project key');
      }
      return deleteProjectAlmBinding(key);
    },
    onSuccess: () => {
      client.invalidateQueries({
        queryKey: ['devops_integration', key, 'binding'],
      });
      invalidateValidateProjectAlmBindingQuery(key as string);
    },
  });
}

const getSetProjectBindingFn = async (data: SetBindingParams) => {
  const { dopSettings } = await getDopSettings();
  const dop = dopSettings.find((s) => s.key === data.almSetting);
  if (!dop) {
    const description = `DevOps platform setting not found: ${data.almSetting}`;
    toast.error({ description, duration: 'short' });
    throw new Error(description);
  }

  const {
    alm,
    inlineAnnotationsEnabled,
    project,
    projectName,
    monorepo,
    slug,
    repository,
    summaryCommentEnabled,
  } = data;

  const base = {
    devOpsPlatformSettingId: dop.id,
    monorepo,
    projectKey: project,
    projectName,
  };

  switch (alm) {
    case AlmKeys.Azure:
      return updateBoundProject({
        ...base,
        inlineAnnotationsEnabled,
        projectIdentifier: slug,
        repositoryIdentifier: repository,
      });
    case AlmKeys.BitbucketServer:
      return updateBoundProject({
        ...base,
        // For Bitbucket Server, v2 repositoryIdentifier = slug (repo slug),
        // projectIdentifier = repository (project key).
        projectIdentifier: repository,
        repositoryIdentifier: slug,
      });
    case AlmKeys.BitbucketCloud:
    case AlmKeys.GitLab:
      return updateBoundProject({
        ...base,
        repositoryIdentifier: repository,
      });
    case AlmKeys.GitHub:
      return updateBoundProject({
        ...base,
        repositoryIdentifier: repository,
        summaryCommentEnabled,
      });
    default:
      return Promise.reject();
  }
};

type SetBindingParams = ProjectAlmBindingParams & {
  projectName: string;
  repository: string;
} & (
    | {
        alm: AlmKeys.BitbucketServer;
        inlineAnnotationsEnabled?: never;
        slug: string;
        summaryCommentEnabled?: never;
      }
    | {
        alm: AlmKeys.Azure;
        inlineAnnotationsEnabled: boolean;
        slug: string;
        summaryCommentEnabled?: never;
      }
    | {
        alm: AlmKeys.GitHub;
        inlineAnnotationsEnabled?: never;
        slug?: never;
        summaryCommentEnabled: boolean;
      }
    | {
        alm: Exclude<AlmKeys, AlmKeys.Azure | AlmKeys.GitHub | AlmKeys.BitbucketServer>;
        inlineAnnotationsEnabled?: never;
        slug?: never;
        summaryCommentEnabled?: never;
      }
  );

export function useSetProjectBindingMutation() {
  const client = useQueryClient();
  const invalidateValidateProjectAlmBindingQuery = useInvalidateValidateProjectAlmBindingQuery();
  return useMutation({
    mutationFn: (data: SetBindingParams) => getSetProjectBindingFn(data),
    onSuccess: (_, variables) => {
      client.invalidateQueries({
        queryKey: ['devops_integration', variables.project, 'binding'],
      });
      invalidateValidateProjectAlmBindingQuery(variables.project);
    },
  });
}

const getCredentialCheckQueryKey = (almSetting: string) =>
  ['devops_integration', 'credential', almSetting] as const;

export const useCredentialCheckQuery = createQueryHook((almSetting: string) =>
  queryOptions({
    queryKey: getCredentialCheckQueryKey(almSetting),
    queryFn: () => checkPersonalAccessTokenIsValid(almSetting),
    staleTime: StaleTime.LIVE,
  }),
);

export function useSavePersonalAccessTokenMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      almSetting,
      pat,
      username,
    }: {
      almSetting: string;
      pat: string;
      username?: string;
    }) => {
      await setAlmPersonalAccessToken(almSetting, pat, username);
      // Setting the token does not check it, so it must be validated right after.
      return checkPersonalAccessTokenIsValid(almSetting);
    },
    // The stored token is now the new one, so the cached check result must follow it.
    onSuccess: (result, { almSetting }) => {
      client.setQueryData(getCredentialCheckQueryKey(almSetting), result);
    },
    // The token may have been set before the failure, so the cached result is no longer reliable.
    onError: (_, { almSetting }) => {
      void client.invalidateQueries({ queryKey: getCredentialCheckQueryKey(almSetting) });
    },
  });
}
