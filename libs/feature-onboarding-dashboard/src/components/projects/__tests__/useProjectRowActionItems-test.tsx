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

import { renderHook } from '@testing-library/react';
import { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router';
import { getContextWrapper } from '~adapters/helpers/test-utils';
import { SharedDocLink } from '~adapters/helpers/docs';
import { PROJECT_ALM_BINDING_SETTINGS_CATEGORY } from '~adapters/helpers/urls';
import { useComponentConfigurationQuery } from '~shared/queries/navigation';
import {
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
} from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectGateStatus,
  OnboardingProjectScanHealth,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { RowActionKind } from '../../../types/types';
import { useRerunAutomaticAnalysisMutation } from '../projectRowActionMutations';
import { ProjectRowAction } from '../projectRowActions';
import { ProjectRowActionItem, useProjectRowActionItems } from '../useProjectRowActionItems';

/**
 * Automatic analysis only exists on SQ-Cloud, so its mutation is stubbed here: that is what lets
 * this file assert both what an offered entry does and that a product without one drops it, no
 * matter which product runs the test.
 */
jest.mock('../projectRowActionMutations', () => ({
  useRerunAutomaticAnalysisMutation: jest.fn(),
}));

/** Stubbed so each case states the access of the reader rather than waiting for a request. */
jest.mock('~shared/queries/navigation', () => ({
  useComponentConfigurationQuery: jest.fn(),
}));

const PROJECT_KEY = 'identity-lib';

/** Analysed by automatic analysis: the state whose menu offers the most actions. */
const AUTOSCANNED_PROJECT: OnboardingProject = {
  alm: OnboardingDevopsPlatform.Github,
  analysisMode: OnboardingProjectAnalysisMode.Automatic,
  gateStatus: OnboardingProjectGateStatus.Passed,
  key: PROJECT_KEY,
  name: PROJECT_KEY,
  scanHealth: OnboardingProjectScanHealth.Healthy,
  scanStatus: OnboardingProjectScanStatus.Scanned,
};

/** Never analysed and bound to no repository: the only state whose menu offers to bind it. */
const UNBOUND_PROJECT: OnboardingProject = {
  ...AUTOSCANNED_PROJECT,
  alm: null,
  analysisMode: OnboardingProjectAnalysisMode.None,
  scanStatus: OnboardingProjectScanStatus.NotScanned,
};

const rerunAutomaticAnalysis = jest.fn();
const onRestoreAccess = jest.fn();

/** `undefined` while the answer is still on its way, or when the lookup failed, as the query reports it. */
function mockProjectAccess(hasAccess: boolean | undefined, isError = false) {
  jest
    .mocked(useComponentConfigurationQuery)
    .mockReturnValue({ data: hasAccess, isError } as ReturnType<
      typeof useComponentConfigurationQuery
    >);
}

/** Offers the re-run mutation the way SQ-Cloud does, or drops it the way SQ-Server does. */
function mockAutomaticAnalysisSupport(isSupported: boolean) {
  jest
    .mocked(useRerunAutomaticAnalysisMutation)
    .mockReturnValue(
      isSupported
        ? ({ mutate: rerunAutomaticAnalysis } as unknown as ReturnType<
            typeof useRerunAutomaticAnalysisMutation
          >)
        : undefined,
    );
}

function Wrapper({ children }: Readonly<PropsWithChildren>) {
  const ContextWrapper = getContextWrapper();

  return (
    <MemoryRouter>
      <ContextWrapper>{children}</ContextWrapper>
    </MemoryRouter>
  );
}

function renderProjectRowActionItems(
  project = AUTOSCANNED_PROJECT,
  ciStatus?: CiConfigurationProjectStatus,
): ProjectRowActionItem[] {
  const { result } = renderHook(
    () => useProjectRowActionItems(project, { ciStatus, onRestoreAccess, shouldCheckAccess: true }),
    { wrapper: Wrapper },
  );

  return result.current;
}

/**
 * Activates the entry of an action that runs something rather than navigating. Missing entries
 * throw, so a test asking for one that the menu dropped fails here instead of silently passing.
 */
function activate(items: ProjectRowActionItem[], action: ProjectRowAction) {
  const item = items.find((candidate) => candidate.action === action);

  if (item?.kind !== RowActionKind.Button) {
    throw new Error(`The menu offers no button entry for ${action}`);
  }

  item.onClick();
}

/** Destination of an entry that navigates. Mirrors {@link activate} for the link entries. */
function linkTarget(items: ProjectRowActionItem[], action: ProjectRowAction) {
  const item = items.find((candidate) => candidate.action === action);

  if (item?.kind !== RowActionKind.Link) {
    throw new Error(`The menu offers no link entry for ${action}`);
  }

  return item.to;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockAutomaticAnalysisSupport(true);
  mockProjectAccess(false);
});

it('runs the automatic analysis of the project when its entry is activated', () => {
  const items = renderProjectRowActionItems();

  activate(items, ProjectRowAction.RerunAutomaticAnalysis);

  expect(rerunAutomaticAnalysis).toHaveBeenCalledWith(PROJECT_KEY);
});

it('drops the re-run entry on the products without automatic analysis', () => {
  mockAutomaticAnalysisSupport(false);

  const actions = renderProjectRowActionItems().map(({ action }) => action);

  // Dropped rather than shown disabled, so the menu never offers a dead end.
  expect(actions).not.toContain(ProjectRowAction.RerunAutomaticAnalysis);
  expect(actions).toContain(ProjectRowAction.RestoreAccess);
});

it('offers to restore access instead of configuring CI when the reader lost access', () => {
  const actions = renderProjectRowActionItems().map(({ action }) => action);

  expect(actions).toContain(ProjectRowAction.RestoreAccess);
  expect(actions).not.toContain(ProjectRowAction.ConfigureCi);
});

it('opens the CI setup in a new tab', () => {
  mockProjectAccess(true);

  const item = renderProjectRowActionItems().find(
    ({ action }) => action === ProjectRowAction.ConfigureCi,
  );

  expect(item).toMatchObject({ isExternal: true, kind: RowActionKind.Link });
});

it('holds the slot of the CI setup entry with a disabled placeholder until the access lookup answers', () => {
  mockProjectAccess(undefined);

  const item = renderProjectRowActionItems().find(
    ({ action }) => action === ProjectRowAction.ConfigureCi,
  );

  // Not the entry itself, so the lookup answering never swaps it for another under the cursor.
  expect(item).toMatchObject({ isCheckingAccess: true, isDisabled: true });
  expect(item).not.toHaveProperty('isExternal');
});

it.each([
  ['once the reader is known to have access', true, false],
  ['when the access lookup failed', undefined, true],
])('offers the CI setup entry %s', (_, hasAccess, isError) => {
  mockProjectAccess(hasAccess, isError);

  const item = renderProjectRowActionItems().find(
    ({ action }) => action === ProjectRowAction.ConfigureCi,
  );

  expect(item).toMatchObject({ isExternal: true, kind: RowActionKind.Link });
  expect(item).not.toHaveProperty('isCheckingAccess');
  expect(item).not.toHaveProperty('isDisabled');
});

it('opens the confirmation modal instead of restoring access straight away', () => {
  const items = renderProjectRowActionItems();

  activate(items, ProjectRowAction.RestoreAccess);

  expect(onRestoreAccess).toHaveBeenCalled();
});

it.each([
  ['still has access to the project', true],
  ['access is not known yet', undefined],
])('drops the restore access entry when the reader %s', (_, hasAccess) => {
  mockProjectAccess(hasAccess);

  const actions = renderProjectRowActionItems().map(({ action }) => action);

  expect(actions).not.toContain(ProjectRowAction.RestoreAccess);
  expect(actions).toContain(ProjectRowAction.ConfigureCi);
});

it('sends an unbound project to the binding section of its settings', () => {
  const items = renderProjectRowActionItems(UNBOUND_PROJECT);

  // The settings category is product-specific ('pull_request_decoration_binding' on SQ-Server,
  // 'project_binding' on SQ-Cloud), so it is read from the adapter rather than spelled out here.
  expect(linkTarget(items, ProjectRowAction.BindProject)).toEqual({
    pathname: '/project/settings',
    search: `?id=${PROJECT_KEY}&category=${PROJECT_ALM_BINDING_SETTINGS_CATEGORY}`,
  });
});

const NOT_SCANNED_PROJECT: OnboardingProject = {
  ...UNBOUND_PROJECT,
  alm: OnboardingDevopsPlatform.Gitlab,
};

function mockCiStatus(provider: string): CiConfigurationProjectStatus {
  return {
    mergeRequestUrl: 'https://example.com/acme/identity-lib/-/merge_requests/1',
    projectKey: PROJECT_KEY,
    provider,
    state: CiConfigurationMergeRequestState.Merged,
  };
}

describe('the analysis token entry', () => {
  it.each([
    ['a GitLab merge request', OnboardingDevopsPlatform.Gitlab, 'GITLAB', 'CIAnalysisTokenGitLab'],
    ['a GitHub pull request', OnboardingDevopsPlatform.Github, 'GITHUB', 'CIAnalysisTokenGitHub'],
  ] as const)('leads to the guide of the platform of %s', (_, alm, provider, link) => {
    mockProjectAccess(true);

    const items = renderProjectRowActionItems(
      { ...NOT_SCANNED_PROJECT, alm },
      mockCiStatus(provider),
    );

    expect(linkTarget(items, ProjectRowAction.AddAnalysisToken)).toContain(SharedDocLink[link]);
  });

  it('keeps the general guide of a scan for the entry that explains how to run one', () => {
    mockProjectAccess(true);

    expect(
      linkTarget(
        renderProjectRowActionItems({
          ...AUTOSCANNED_PROJECT,
          analysisMode: OnboardingProjectAnalysisMode.Ci,
        }),
        ProjectRowAction.HowToRunNewScan,
      ),
    ).toContain(SharedDocLink.CIAnalysisSetup);
  });
});
