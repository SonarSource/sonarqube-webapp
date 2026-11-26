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

import { Paging } from './paging';

export enum CiConfigurationProvider {
  Github = 'GITHUB',
  Gitlab = 'GITLAB',
}

export enum CiConfigurationTriggerOn {
  Both = 'BOTH',
  Main = 'MAIN',
  MergeRequest = 'MR',
  /** GitHub only: the counterpart of `MR`. */
  PullRequest = 'PR',
}

export enum CiConfigurationCredentialType {
  PersonalAccessToken = 'PERSONAL_ACCESS_TOKEN',
}

export enum CiConfigurationRunStatus {
  Cancelled = 'CANCELLED',
  Completed = 'COMPLETED',
  Failed = 'FAILED',
  Queued = 'QUEUED',
  Running = 'RUNNING',
}

export enum CiConfigurationItemStatus {
  Failed = 'FAILED',
  Opened = 'OPENED',
  Queued = 'QUEUED',
  Running = 'RUNNING',
  Skipped = 'SKIPPED',
  WouldOpen = 'WOULD_OPEN',
}

export enum CiConfigurationSkipReason {
  AlreadyConfigured = 'ALREADY_CONFIGURED',
  CustomCiConfigPath = 'CUSTOM_CI_CONFIG_PATH',
  MrAlreadyOpen = 'MR_ALREADY_OPEN',
  NotInSonarqube = 'NOT_IN_SONARQUBE',
  OtherCiDetected = 'OTHER_CI_DETECTED',
  StageNotInCi = 'STAGE_NOT_IN_CI',
  /** GitHub only: another file already sits where the analysis workflow goes. */
  WorkflowCollision = 'WORKFLOW_COLLISION',
}

/** `allowFailure` and `stage` are GitLab only: the server refuses them for GitHub. */
export interface CiConfigurationOptions {
  allowFailure?: boolean;
  /** Name of the Actions secret (GitHub) holding the SonarQube token. Defaults to SONAR_TOKEN. */
  sonarTokenVarName?: string;
  /** Pipeline stage of the generated job. The backend picks its default when omitted. */
  stage?: string;
  triggerOn?: CiConfigurationTriggerOn;
}

/** Carries the secret of a run. Never put it in a cache key, a URL or a telemetry event. */
export interface CiConfigurationCredential {
  token: string;
  type: CiConfigurationCredentialType;
}

export interface CreateCiConfigurationRunRequest {
  credential: CiConfigurationCredential;
  /** Optional when the server has exactly one configuration of the provider. */
  dopSettingKey?: string;
  dryRun?: boolean;
  options?: CiConfigurationOptions;
  provider: CiConfigurationProvider;
  selection: { projectKeys: string[] };
}

export interface CreateCiConfigurationRunResponse {
  id: string;
  status: CiConfigurationRunStatus;
}

export interface CiConfigurationRunCounts {
  failed: number;
  opened: number;
  queued: number;
  running: number;
  skipped: number;
  total: number;
  wouldOpen: number;
}

export interface CiConfigurationRun {
  counts: CiConfigurationRunCounts;
  createdAt: string;
  createdBy: string;
  dopSettingKey: string;
  dryRun: boolean;
  /** Run-level failure message, absent or null unless the run failed. */
  error?: string | null;
  finishedAt?: string | null;
  id: string;
  provider: CiConfigurationProvider;
  skippedByReason: Partial<Record<CiConfigurationSkipReason, number>>;
  startedAt?: string | null;
  status: CiConfigurationRunStatus;
}

export interface CiConfigurationRunItem {
  error?: string | null;
  mergeRequestUrl?: string | null;
  /** Null or absent when the repository is not bound to a SonarQube project. */
  projectKey?: string | null;
  repository: string;
  skipReason?: CiConfigurationSkipReason | null;
  status: CiConfigurationItemStatus;
}

export interface CiConfigurationRunItemsResponse {
  items: CiConfigurationRunItem[];
  page: Paging;
}

export interface CiConfigurationRunsResponse {
  runs: CiConfigurationRun[];
}

/** What the server offers for this scope; every capability is off when the answer is unknown. */
export interface CiConfigurationCapabilities {
  providers: string[];
  /** Starting and following runs that open the merge requests. Off while the feature is gated. */
  runs: boolean;
  /** The merge request state lookup of the projects. */
  status: boolean;
}

export enum CiConfigurationMergeRequestState {
  Closed = 'CLOSED',
  Merged = 'MERGED',
  None = 'NONE',
  Open = 'OPEN',
  Unknown = 'UNKNOWN',
}

export interface CiConfigurationProjectStatus {
  mergeRequestUrl?: string | null;
  projectKey: string;
  /** The platform of the merge request, which decides whether it is called a pull request. */
  provider?: string | null;
  state: CiConfigurationMergeRequestState;
  /** When the request reached its state: opened, merged or closed. Absent from older servers. */
  stateSince?: string | null;
}

export interface CiConfigurationStatusResponse {
  projects: CiConfigurationProjectStatus[];
}
