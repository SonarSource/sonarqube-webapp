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
import { OnboardingProject } from '~shared/types/onboarding';
import {
  CiConfigurationVisibleState,
  isCiConfigurationStatusRequested,
  isValidCiConfigurationStateSince,
  isVisibleCiConfigurationState,
} from '../ci-configuration/ciConfigurationStatus';

const PREFIX = 'onboarding_dashboard.ci_configuration.status';
const PULL_REQUEST_PROVIDERS: ReadonlySet<string> = new Set(['GITHUB']);

/** What the platform of the project calls the request that configures its CI. */
type CiRequestKind = 'merge_request' | 'pull_request';

/** Where the request that configures the CI of a project stands. */
export interface CiRequestStatus {
  requestKind: CiRequestKind;
  /** When the request reached its state; only there when it can be shown as a time ago. */
  since?: string;
  state: CiConfigurationVisibleState;
  /** Where the request is, when it is a web address. */
  url?: string;
}

/** Only web URLs are linked: the address comes from the platform, not from this page. */
function isWebUrl(url: string | null | undefined): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

/**
 * The request of a project, when there is one to show: only a GitHub or GitLab project that was
 * never scanned has one, and only while it is open, merged or closed. For any other project, or a
 * request that is none, unknown or not looked up, there is nothing to show.
 */
export function getCiRequestStatus(
  project: OnboardingProject,
  ciStatus?: CiConfigurationProjectStatus,
): CiRequestStatus | undefined {
  if (
    ciStatus === undefined ||
    !isCiConfigurationStatusRequested(project) ||
    !isVisibleCiConfigurationState(ciStatus.state)
  ) {
    return undefined;
  }

  const { mergeRequestUrl, provider, state, stateSince } = ciStatus;

  return {
    requestKind:
      typeof provider === 'string' && PULL_REQUEST_PROVIDERS.has(provider)
        ? 'pull_request'
        : 'merge_request',
    since: isValidCiConfigurationStateSince(stateSince) ? stateSince : undefined,
    state,
    url: isWebUrl(mergeRequestUrl) ? mergeRequestUrl : undefined,
  };
}

/** What the footer of the popover of a request offers to do next. */
export enum CiRequestPopoverFooter {
  /** Leads to the request itself. */
  ViewRequest = 'VIEW_REQUEST',
  /** Leads to the documentation on what to check when no analysis follows. */
  Troubleshoot = 'TROUBLESHOOT',
  /** Leads to where CI is set up. */
  SetUpCi = 'SET_UP_CI',
}

export interface CiRequestPopoverContent {
  /** The message that tells what the request means for the project. */
  descriptionKey: string;
  /** The message that tells since when, with the time to fill in. */
  sinceKey: string;
  titleKey: string;
  footer: CiRequestPopoverFooter;
}

/** What the popover of a request says, in the words of the platform of the project. */
export function getCiRequestPopoverContent({
  requestKind,
  state,
}: CiRequestStatus): CiRequestPopoverContent {
  switch (state) {
    case CiConfigurationMergeRequestState.Open:
      return {
        descriptionKey: `${PREFIX}.open.hint`,
        footer: CiRequestPopoverFooter.ViewRequest,
        sinceKey: `${PREFIX}.open.since`,
        titleKey: `${PREFIX}.open.${requestKind}`,
      };
    case CiConfigurationMergeRequestState.Merged:
      return {
        descriptionKey: `${PREFIX}.merged.hint.${requestKind}`,
        footer: CiRequestPopoverFooter.Troubleshoot,
        sinceKey: `${PREFIX}.merged.since`,
        titleKey: `${PREFIX}.merged.title`,
      };
    case CiConfigurationMergeRequestState.Closed:
      return {
        descriptionKey: `${PREFIX}.closed.hint`,
        footer: CiRequestPopoverFooter.SetUpCi,
        sinceKey: `${PREFIX}.closed.since`,
        titleKey: `${PREFIX}.closed.title`,
      };
  }
}
