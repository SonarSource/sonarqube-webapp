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
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
} from '~shared/types/ci-configuration';
import {
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanHealth,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { PROJECT_HEALTH_FEATURE_ENABLED } from '../../types/types';
import { SharedDocLink } from '~adapters/helpers/docs';
import { CiRequestStatus, getCiRequestStatus } from './ciRequestStatus';

/** Every action the row menu of a project table can offer. */
export enum ProjectRowAction {
  AddAnalysisToken = 'ADD_ANALYSIS_TOKEN',
  BindProject = 'BIND_PROJECT',
  CheckPipeline = 'CHECK_PIPELINE',
  ConfigureCi = 'CONFIGURE_CI',
  HowToRunNewScan = 'HOW_TO_RUN_NEW_SCAN',
  RerunAutomaticAnalysis = 'RERUN_AUTOMATIC_ANALYSIS',
  RestoreAccess = 'RESTORE_ACCESS',
  ReviewRequest = 'REVIEW_REQUEST',
  ViewClosedRequest = 'VIEW_CLOSED_REQUEST',
}

export const PROJECT_ROW_ACTION_LABEL_KEYS: Record<ProjectRowAction, string> = {
  [ProjectRowAction.AddAnalysisToken]: 'onboarding_dashboard.projects.action.add_analysis_token',
  [ProjectRowAction.BindProject]: 'onboarding_dashboard.projects.action.bind_project',
  [ProjectRowAction.CheckPipeline]: 'onboarding_dashboard.projects.action.check_pipeline',
  [ProjectRowAction.ConfigureCi]: 'onboarding_dashboard.projects.action.configure_ci',
  [ProjectRowAction.HowToRunNewScan]: 'onboarding_dashboard.projects.action.how_to_run_new_scan',
  [ProjectRowAction.RerunAutomaticAnalysis]:
    'onboarding_dashboard.projects.action.rerun_automatic_analysis',
  [ProjectRowAction.RestoreAccess]: 'onboarding_dashboard.projects.action.restore_access',
  [ProjectRowAction.ReviewRequest]:
    'onboarding_dashboard.projects.action.review_request.merge_request',
  [ProjectRowAction.ViewClosedRequest]:
    'onboarding_dashboard.projects.action.view_closed_request.merge_request',
};

export const PROJECT_ROW_ACTION_TELEMETRY: Record<ProjectRowAction, OnboardingDashboardAction> = {
  [ProjectRowAction.AddAnalysisToken]: OnboardingDashboardAction.OpenCiConfigurationTokenDocs,
  [ProjectRowAction.BindProject]: OnboardingDashboardAction.BindProject,
  [ProjectRowAction.CheckPipeline]: OnboardingDashboardAction.OpenCiConfigurationPipeline,
  [ProjectRowAction.ConfigureCi]: OnboardingDashboardAction.ConfigureCi,
  [ProjectRowAction.HowToRunNewScan]: OnboardingDashboardAction.HowToRunNewScan,
  [ProjectRowAction.RerunAutomaticAnalysis]: OnboardingDashboardAction.RerunAutomaticAnalysis,
  [ProjectRowAction.RestoreAccess]: OnboardingDashboardAction.RestoreProjectAccess,
  [ProjectRowAction.ReviewRequest]: OnboardingDashboardAction.OpenCiConfigurationMergeRequest,
  [ProjectRowAction.ViewClosedRequest]: OnboardingDashboardAction.OpenCiConfigurationMergeRequest,
};

/** Imported but never analysed: the user needs to get a first scan running. */
const NOT_SCANNED_ACTIONS = [ProjectRowAction.ConfigureCi, ProjectRowAction.RestoreAccess];

/**
 * Same, for a project no DevOps platform repository is bound to. Binding is what unlocks pull
 * request decoration, so the menu of an unbound project offers the shortcut to that setting.
 */
const NOT_SCANNED_UNBOUND_ACTIONS = [...NOT_SCANNED_ACTIONS, ProjectRowAction.BindProject];

/** Analysed by automatic analysis: can be re-run, or upgraded to a full CI scan. */
const AUTOSCAN_ACTIONS = [
  ProjectRowAction.ConfigureCi,
  ProjectRowAction.RerunAutomaticAnalysis,
  ProjectRowAction.RestoreAccess,
];

/** Analysed by a CI pipeline: nothing to configure, only guidance on scanning again. */
const CI_SCAN_ACTIONS = [ProjectRowAction.HowToRunNewScan];

/**
 * Fallback for the states the design doesn't cover — a failed scan, or an analysed project with no
 * CI/automatic analysis mode (a local scan). None of the remediation actions is known to apply, so
 * nothing is offered: the project name already links to the project.
 */
const NO_ACTIONS: readonly ProjectRowAction[] = [];

/**
 * Menus of the analysed projects, keyed by analysis mode. Adding an analysis mode to the design
 * means adding an entry here, not another branch in {@link getProjectRowActions}.
 */
const ANALYSED_ACTIONS_BY_ANALYSIS_MODE: Partial<
  Record<OnboardingProjectAnalysisMode, readonly ProjectRowAction[]>
> = {
  [OnboardingProjectAnalysisMode.Ci]: CI_SCAN_ACTIONS,
  [OnboardingProjectAnalysisMode.Automatic]: AUTOSCAN_ACTIONS,
};

/**
 * Actions that need administration rights the reader may not have — the pages they lead to are
 * guarded by the backend, so offering them without the "Create projects" permission would only
 * navigate to a refusal. When every action of a row is gated this way, the row menu is replaced by
 * a permission popover so the user understands why nothing happens.
 */
export const PERMISSION_REQUIRED_ACTIONS = new Set([
  ProjectRowAction.BindProject,
  ProjectRowAction.ConfigureCi,
  ProjectRowAction.RerunAutomaticAnalysis,
  ProjectRowAction.RestoreAccess,
]);

/**
 * The menu of a project never scanned, depending on where its request stands. Only a project bound
 * to GitHub or GitLab has a request to show, so there is never anything to bind here.
 */
function getRequestActions({ state }: CiRequestStatus): readonly ProjectRowAction[] {
  switch (state) {
    case CiConfigurationMergeRequestState.Open:
      return [
        ProjectRowAction.ReviewRequest,
        ProjectRowAction.ConfigureCi,
        ProjectRowAction.RestoreAccess,
      ];
    case CiConfigurationMergeRequestState.Merged:
      return [
        ProjectRowAction.CheckPipeline,
        ProjectRowAction.AddAnalysisToken,
        ProjectRowAction.RestoreAccess,
      ];
    case CiConfigurationMergeRequestState.Closed:
      return [
        ProjectRowAction.ConfigureCi,
        ProjectRowAction.ViewClosedRequest,
        ProjectRowAction.RestoreAccess,
      ];
  }
}

/**
 * The label of an entry of the row menu. Some depend on the request of the row: its platform calls
 * it a merge request or a pull request, and "Configure CI" says what it is for at that point.
 */
export function getProjectRowActionLabelKey(
  action: ProjectRowAction,
  request?: CiRequestStatus,
): string {
  const prefix = 'onboarding_dashboard.projects.action';

  switch (action) {
    case ProjectRowAction.ReviewRequest:
      return `${prefix}.review_request.${request?.requestKind ?? 'merge_request'}`;
    case ProjectRowAction.ViewClosedRequest:
      return `${prefix}.view_closed_request.${request?.requestKind ?? 'merge_request'}`;
    case ProjectRowAction.ConfigureCi:
      if (request?.state === CiConfigurationMergeRequestState.Open) {
        return `${prefix}.set_up_ci_manually`;
      }
      if (request?.state === CiConfigurationMergeRequestState.Closed) {
        return `${prefix}.set_up_ci_again`;
      }

      return PROJECT_ROW_ACTION_LABEL_KEYS[action];
    case ProjectRowAction.AddAnalysisToken:
    case ProjectRowAction.BindProject:
    case ProjectRowAction.CheckPipeline:
    case ProjectRowAction.HowToRunNewScan:
    case ProjectRowAction.RerunAutomaticAnalysis:
    case ProjectRowAction.RestoreAccess:
      return PROJECT_ROW_ACTION_LABEL_KEYS[action];
  }
}

/**
 * Where the analysis token of a project goes depends on the platform of its request; a row without
 * one gets the general guide.
 */
export function getAnalysisTokenDocLink(request?: CiRequestStatus): SharedDocLink {
  if (request === undefined) {
    return SharedDocLink.CIAnalysisSetup;
  }

  return request.requestKind === 'pull_request'
    ? SharedDocLink.CIAnalysisTokenGitHub
    : SharedDocLink.CIAnalysisTokenGitLab;
}

const GITLAB_REQUEST_URL = /^(https?:\/\/.+?)\/-\/merge_requests\/\d+(?:[/?#].*)?$/i;
const GITHUB_REQUEST_URL = /^(https?:\/\/[^/]+\/[^/]+\/[^/]+)\/pull\/\d+(?:[/?#].*)?$/i;

/**
 * Where the pipelines of the repository of a request are: its address, taken from the one of the
 * request itself, which is all that is known. `undefined` when the address is not one of the
 * platform's, rather than a guess.
 */
export function getPipelinesUrl({ requestKind, url }: CiRequestStatus): string | undefined {
  if (url === undefined) {
    return undefined;
  }

  if (requestKind === 'pull_request') {
    const [, repository] = GITHUB_REQUEST_URL.exec(url) ?? [];

    return repository === undefined ? undefined : `${repository}/actions`;
  }

  const [, repository] = GITLAB_REQUEST_URL.exec(url) ?? [];

  return repository === undefined ? undefined : `${repository}/-/pipelines`;
}

/**
 * The actions offered for a project, in the order the design lists them.
 *
 * The states are discriminated the same way {@link getOnboardingBadge} picks the scan status badge
 * — failed, then analysed (by analysis mode), then not yet scanned — so the menu always matches the
 * badge the user sees in the same row; a project not scanned yet is told further by where its CI
 * configuration request stands. There's no "import this repository" entry: this endpoint
 * only ever lists imported projects.
 */
export function getProjectRowActions(
  project: OnboardingProject,
  ciStatus?: CiConfigurationProjectStatus,
): readonly ProjectRowAction[] {
  if (PROJECT_HEALTH_FEATURE_ENABLED && project.scanHealth === OnboardingProjectScanHealth.Failed) {
    return NO_ACTIONS;
  }

  if (project.scanStatus === OnboardingProjectScanStatus.Scanned) {
    return ANALYSED_ACTIONS_BY_ANALYSIS_MODE[project.analysisMode] ?? NO_ACTIONS;
  }

  const request = getCiRequestStatus(project, ciStatus);

  if (request !== undefined) {
    return getRequestActions(request);
  }

  return project.alm === null ? NOT_SCANNED_UNBOUND_ACTIONS : NOT_SCANNED_ACTIONS;
}
