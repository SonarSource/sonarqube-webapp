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

import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';

/** Why a project cannot be part of a CI configuration run. */
export enum CiSelectionBlockedReason {
  AlreadyAnalyzed = 'ALREADY_ANALYZED',
  /** The platform of the project is not one the server can open requests on. */
  NotSupported = 'NOT_SUPPORTED',
  /** The selection holds projects of another platform, and a run targets a single one. */
  OtherPlatform = 'OTHER_PLATFORM',
}

/** What decides whether a project may be selected, besides the project itself. */
export interface CiSelectionContext {
  /** The platforms the server runs on, narrowed to the ones that have a configuration to use. */
  offeredProviders: readonly CiConfigurationProvider[];
  /** The platform of the projects selected so far, if any. */
  selectedProvider?: CiConfigurationProvider;
}

const PLATFORM_PROVIDERS: Partial<Record<OnboardingDevopsPlatform, CiConfigurationProvider>> = {
  [OnboardingDevopsPlatform.Github]: CiConfigurationProvider.Github,
  [OnboardingDevopsPlatform.Gitlab]: CiConfigurationProvider.Gitlab,
};

/** The platform a run on this project would target, or `undefined` when none can be. */
export function getCiProvider(project: OnboardingProject): CiConfigurationProvider | undefined {
  return project.alm === null ? undefined : PLATFORM_PROVIDERS[project.alm];
}

/** The DevOps platform of a run, to show with the icon of the repositories of the run. */
export function getCiProviderPlatform(provider: CiConfigurationProvider) {
  return provider === CiConfigurationProvider.Github
    ? OnboardingDevopsPlatform.Github
    : OnboardingDevopsPlatform.Gitlab;
}

const PREFIX = 'onboarding_dashboard.ci_configuration.selection.blocked';

/**
 * The message that says why a project is blocked. A server that only runs on GitLab names it, as
 * it always did; one that also runs on GitHub names both.
 */
export function getCiSelectionBlockedMessageKey(
  reason: CiSelectionBlockedReason,
  { offeredProviders }: CiSelectionContext,
) {
  switch (reason) {
    case CiSelectionBlockedReason.AlreadyAnalyzed:
      return `${PREFIX}.already_analyzed`;
    case CiSelectionBlockedReason.OtherPlatform:
      return `${PREFIX}.other_platform`;
    case CiSelectionBlockedReason.NotSupported:
      return offeredProviders.includes(CiConfigurationProvider.Github)
        ? `${PREFIX}.unsupported_platform`
        : `${PREFIX}.not_gitlab`;
  }
}

/**
 * What stops a project from being selected, or `undefined` when it can be. Only projects bound to
 * a platform the server runs on are in reach, a project that was analyzed, or already has an
 * analysis mode, has nothing left to configure, and a run targets one platform only: once a
 * project is selected, the projects of the other platform wait.
 */
export function getCiSelectionBlockedReason(
  project: OnboardingProject,
  { offeredProviders, selectedProvider }: CiSelectionContext,
): CiSelectionBlockedReason | undefined {
  const provider = getCiProvider(project);

  if (provider === undefined || !offeredProviders.includes(provider)) {
    return CiSelectionBlockedReason.NotSupported;
  }

  if (
    project.scanStatus !== OnboardingProjectScanStatus.NotScanned ||
    project.analysisMode !== OnboardingProjectAnalysisMode.None
  ) {
    return CiSelectionBlockedReason.AlreadyAnalyzed;
  }

  if (selectedProvider !== undefined && provider !== selectedProvider) {
    return CiSelectionBlockedReason.OtherPlatform;
  }

  return undefined;
}

export function isCiSelectable(project: OnboardingProject, context: CiSelectionContext) {
  return getCiSelectionBlockedReason(project, context) === undefined;
}

/**
 * The projects "select all" acts on: the eligible ones of a single platform, which is the one of
 * the selection or, when nothing is selected yet, the one of the first eligible project.
 */
export function getCiSelectableProjects(
  projects: readonly OnboardingProject[],
  context: CiSelectionContext,
) {
  const selectable = projects.filter((project) => isCiSelectable(project, context));

  if (context.selectedProvider !== undefined || selectable.length === 0) {
    return selectable;
  }

  const provider = getCiProvider(selectable[0]);

  return selectable.filter((project) => getCiProvider(project) === provider);
}
