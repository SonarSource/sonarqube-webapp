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

import { BadgeVariety } from '@sonarsource/echoes-react';
import {
  CiConfigurationItemStatus,
  CiConfigurationProvider,
  CiConfigurationRunStatus,
  CiConfigurationSkipReason,
  CiConfigurationTriggerOn,
} from '~shared/types/ci-configuration';

const PREFIX = 'onboarding_dashboard.ci_configuration';

/**
 * The message of a platform. The keys of GitLab, the platform the feature started with, are the
 * plain ones; the variant of GitHub, where a merge request is a pull request, has the suffix.
 */
export function getCiProviderMessageKey(key: string, provider: CiConfigurationProvider) {
  return provider === CiConfigurationProvider.Github ? `${key}.github` : key;
}

export const RUN_STATUS_LABEL_KEYS: Record<CiConfigurationRunStatus, string> = {
  [CiConfigurationRunStatus.Cancelled]: `${PREFIX}.run.status.cancelled`,
  [CiConfigurationRunStatus.Completed]: `${PREFIX}.run.status.completed`,
  [CiConfigurationRunStatus.Failed]: `${PREFIX}.run.status.failed`,
  [CiConfigurationRunStatus.Queued]: `${PREFIX}.run.status.queued`,
  [CiConfigurationRunStatus.Running]: `${PREFIX}.run.status.running`,
};

export const RUN_STATUS_BADGE_VARIETIES: Record<CiConfigurationRunStatus, BadgeVariety> = {
  [CiConfigurationRunStatus.Cancelled]: BadgeVariety.Warning,
  [CiConfigurationRunStatus.Completed]: BadgeVariety.Success,
  [CiConfigurationRunStatus.Failed]: BadgeVariety.Danger,
  [CiConfigurationRunStatus.Queued]: BadgeVariety.Neutral,
  [CiConfigurationRunStatus.Running]: BadgeVariety.Info,
};

export const ITEM_STATUS_LABEL_KEYS: Record<CiConfigurationItemStatus, string> = {
  [CiConfigurationItemStatus.Failed]: `${PREFIX}.item.status.failed`,
  [CiConfigurationItemStatus.Opened]: `${PREFIX}.item.status.opened`,
  [CiConfigurationItemStatus.Queued]: `${PREFIX}.item.status.queued`,
  [CiConfigurationItemStatus.Running]: `${PREFIX}.item.status.running`,
  [CiConfigurationItemStatus.Skipped]: `${PREFIX}.item.status.skipped`,
  [CiConfigurationItemStatus.WouldOpen]: `${PREFIX}.item.status.would_open`,
};

export const ITEM_STATUS_BADGE_VARIETIES: Record<CiConfigurationItemStatus, BadgeVariety> = {
  [CiConfigurationItemStatus.Failed]: BadgeVariety.Danger,
  [CiConfigurationItemStatus.Opened]: BadgeVariety.Success,
  [CiConfigurationItemStatus.Queued]: BadgeVariety.Neutral,
  [CiConfigurationItemStatus.Running]: BadgeVariety.Info,
  [CiConfigurationItemStatus.Skipped]: BadgeVariety.Neutral,
  [CiConfigurationItemStatus.WouldOpen]: BadgeVariety.Info,
};

export const SKIP_REASON_LABEL_KEYS: Record<CiConfigurationSkipReason, string> = {
  [CiConfigurationSkipReason.AlreadyConfigured]: `${PREFIX}.skip.already_configured`,
  [CiConfigurationSkipReason.CustomCiConfigPath]: `${PREFIX}.skip.custom_ci_config_path`,
  [CiConfigurationSkipReason.MrAlreadyOpen]: `${PREFIX}.skip.mr_already_open`,
  [CiConfigurationSkipReason.NotInSonarqube]: `${PREFIX}.skip.not_in_sonarqube`,
  [CiConfigurationSkipReason.OtherCiDetected]: `${PREFIX}.skip.other_ci_detected`,
  [CiConfigurationSkipReason.StageNotInCi]: `${PREFIX}.skip.stage_not_in_ci`,
  [CiConfigurationSkipReason.WorkflowCollision]: `${PREFIX}.skip.workflow_collision`,
};

/** Skips a person can resolve by setting the analysis up by hand, which the tutorial explains. */
export const SKIP_REASONS_WITH_MANUAL_SETUP: ReadonlySet<CiConfigurationSkipReason> = new Set([
  CiConfigurationSkipReason.CustomCiConfigPath,
  CiConfigurationSkipReason.OtherCiDetected,
  CiConfigurationSkipReason.StageNotInCi,
  CiConfigurationSkipReason.WorkflowCollision,
]);

export const TRIGGER_ON_LABEL_KEYS: Record<CiConfigurationTriggerOn, string> = {
  [CiConfigurationTriggerOn.Both]: `${PREFIX}.form.trigger.both`,
  [CiConfigurationTriggerOn.Main]: `${PREFIX}.form.trigger.main`,
  [CiConfigurationTriggerOn.MergeRequest]: `${PREFIX}.form.trigger.mr`,
  [CiConfigurationTriggerOn.PullRequest]: `${PREFIX}.form.trigger.pr`,
};

/** What the analysis can be run on: the requests of the platform, the main branch, or both. */
export const TRIGGER_ON_OPTIONS: Record<CiConfigurationProvider, CiConfigurationTriggerOn[]> = {
  [CiConfigurationProvider.Github]: [
    CiConfigurationTriggerOn.Both,
    CiConfigurationTriggerOn.PullRequest,
    CiConfigurationTriggerOn.Main,
  ],
  [CiConfigurationProvider.Gitlab]: [
    CiConfigurationTriggerOn.Both,
    CiConfigurationTriggerOn.MergeRequest,
    CiConfigurationTriggerOn.Main,
  ],
};

/** "Both" names the requests of the platform, so it has a label of its own on GitHub. */
export function getTriggerOnLabelKey(
  triggerOn: CiConfigurationTriggerOn,
  provider: CiConfigurationProvider,
) {
  return triggerOn === CiConfigurationTriggerOn.Both
    ? getCiProviderMessageKey(TRIGGER_ON_LABEL_KEYS[triggerOn], provider)
    : TRIGGER_ON_LABEL_KEYS[triggerOn];
}

/** What the results table can be narrowed to; `in_progress` covers both unfinished statuses. */
export enum CiRunResultsFilter {
  All = 'all',
  Failed = 'failed',
  InProgress = 'in_progress',
  Opened = 'opened',
  Skipped = 'skipped',
  WouldOpen = 'would_open',
}

export const CI_RUN_RESULTS_FILTER_LABEL_KEYS: Record<CiRunResultsFilter, string> = {
  [CiRunResultsFilter.All]: `${PREFIX}.run.filter.all`,
  [CiRunResultsFilter.Failed]: `${PREFIX}.run.filter.failed`,
  [CiRunResultsFilter.InProgress]: `${PREFIX}.run.filter.in_progress`,
  [CiRunResultsFilter.Opened]: `${PREFIX}.run.filter.opened`,
  [CiRunResultsFilter.Skipped]: `${PREFIX}.run.filter.skipped`,
  [CiRunResultsFilter.WouldOpen]: `${PREFIX}.run.filter.would_open`,
};

export const CI_RUN_RESULTS_FILTER_STATUSES: Record<
  CiRunResultsFilter,
  CiConfigurationItemStatus[] | undefined
> = {
  [CiRunResultsFilter.All]: undefined,
  [CiRunResultsFilter.Failed]: [CiConfigurationItemStatus.Failed],
  [CiRunResultsFilter.InProgress]: [
    CiConfigurationItemStatus.Queued,
    CiConfigurationItemStatus.Running,
  ],
  [CiRunResultsFilter.Opened]: [CiConfigurationItemStatus.Opened],
  [CiRunResultsFilter.Skipped]: [CiConfigurationItemStatus.Skipped],
  [CiRunResultsFilter.WouldOpen]: [CiConfigurationItemStatus.WouldOpen],
};
