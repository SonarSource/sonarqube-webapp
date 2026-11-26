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

import { API_V2_BASE_URL } from '~adapters/helpers/urls';
import { axiosClient, axiosToCatch } from '../helpers/axios-clients';
import {
  CiConfigurationCapabilities,
  CiConfigurationItemStatus,
  CiConfigurationRun,
  CiConfigurationRunItemsResponse,
  CiConfigurationRunsResponse,
  CiConfigurationStatusResponse,
  CreateCiConfigurationRunRequest,
  CreateCiConfigurationRunResponse,
} from '../types/ci-configuration';

const CI_CONFIGURATION_PATH = `${API_V2_BASE_URL}/onboarding/ci-configuration`;
const CI_CONFIGURATION_RUNS_PATH = `${CI_CONFIGURATION_PATH}/runs`;
const CI_CONFIGURATION_CAPABILITIES_PATH = `${CI_CONFIGURATION_PATH}/capabilities`;
const CI_CONFIGURATION_STATUS_PATH = `${CI_CONFIGURATION_PATH}/status`;

function getRunPath(runId: string) {
  return `${CI_CONFIGURATION_RUNS_PATH}/${encodeURIComponent(runId)}`;
}

/** Only sent by SQ-Cloud, where the feature is scoped to an organization. */
export interface CiConfigurationScope {
  organizationKey?: string;
}

export interface CiConfigurationRunItemsQuery extends CiConfigurationScope {
  pageIndex?: number;
  pageSize?: number;
  /** Several statuses are sent as repeated `status` parameters. */
  status?: CiConfigurationItemStatus[];
}

export interface CiConfigurationRunsQuery extends CiConfigurationScope {
  pageSize?: number;
}

export interface CiConfigurationStatusQuery extends CiConfigurationScope {
  /** At most 100 keys, sent as repeated `projectKeys` parameters. */
  projectKeys: string[];
}

/**
 * Not sent through the global-toast client: the pre-flight refusals (invalid token, no GitLab
 * configuration, ...) are shown inline in the form, and the error object carries the request.
 */
export function createCiConfigurationRun(
  data: CreateCiConfigurationRunRequest,
  { organizationKey }: CiConfigurationScope = {},
) {
  return axiosToCatch.post<CreateCiConfigurationRunResponse, CreateCiConfigurationRunRequest>(
    CI_CONFIGURATION_RUNS_PATH,
    data,
    { params: { organizationKey } },
  );
}

/** Polled every couple of seconds, so a failure is handled by the caller rather than toasted. */
export function getCiConfigurationRun(
  runId: string,
  { organizationKey }: CiConfigurationScope = {},
) {
  return axiosToCatch.get<CiConfigurationRun>(getRunPath(runId), { params: { organizationKey } });
}

export function getCiConfigurationRunItems(
  runId: string,
  { status, ...params }: CiConfigurationRunItemsQuery = {},
) {
  return axiosToCatch.get<CiConfigurationRunItemsResponse>(`${getRunPath(runId)}/items`, {
    params: { ...params, status: status !== undefined && status.length > 0 ? status : undefined },
    paramsSerializer: { indexes: null },
  });
}

/** Only used to offer resuming a run, so a failure is the caller's to ignore, not a toast. */
export function getCiConfigurationRuns(params: CiConfigurationRunsQuery = {}) {
  return axiosToCatch.get<CiConfigurationRunsResponse>(CI_CONFIGURATION_RUNS_PATH, { params });
}

export function cancelCiConfigurationRun(
  runId: string,
  { organizationKey }: CiConfigurationScope = {},
) {
  return axiosClient.post(`${getRunPath(runId)}/cancel`, undefined, {
    params: { organizationKey },
  });
}

/** A failure means the capabilities are off, so the caller handles it instead of a toast. */
export function getCiConfigurationCapabilities({ organizationKey }: CiConfigurationScope = {}) {
  return axiosToCatch.get<CiConfigurationCapabilities>(CI_CONFIGURATION_CAPABILITIES_PATH, {
    params: { organizationKey },
  });
}

/** Decorates the table: a failure is silent, the projects then simply show no state. */
export function getCiConfigurationStatus({ projectKeys, ...params }: CiConfigurationStatusQuery) {
  return axiosToCatch.get<CiConfigurationStatusResponse>(CI_CONFIGURATION_STATUS_PATH, {
    params: { ...params, projectKeys },
    paramsSerializer: { indexes: null },
  });
}
