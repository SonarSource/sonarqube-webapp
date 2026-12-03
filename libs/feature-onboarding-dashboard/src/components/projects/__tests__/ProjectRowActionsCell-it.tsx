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

import { Table } from '@sonarsource/echoes-react';
import { waitFor } from '@testing-library/react';
import { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { SharedDocLink } from '~adapters/helpers/docs';
import {
  getProjectCiConfigurationUrl,
  IS_AUTOMATIC_ANALYSIS_SUPPORTED,
} from '~adapters/helpers/onboarding-actions';
import { PROJECT_ALM_BINDING_SETTINGS_CATEGORY } from '~adapters/helpers/urls';
import { server } from '~shared/api/mocks/server';
import {
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
} from '~shared/types/ci-configuration';
import { mockLoggedInUser } from '~shared/helpers/mocks/users';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byRole, byText } from '~shared/helpers/testSelector';
import { useComponentConfigurationQuery } from '~shared/queries/navigation';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectGateStatus,
  OnboardingProjectScanHealth,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { ProjectRowActionsCell } from '../ProjectRowActionsCell';

let mockCanCreateProjects = true;

jest.mock('~adapters/helpers/useCanCreateProjects', () => ({
  useCanCreateProjects: () => mockCanCreateProjects,
}));

const CURRENT_USER_LOGIN = 'luke';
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

/**
 * States what `/api/navigation/component` reports about the access of the reader, and answers the
 * handler so a case can wait for the check to have run.
 */
function mockProjectAccess(hasAccess: boolean) {
  const componentNavigation = jest.fn(() =>
    HttpResponse.json({
      configuration: { canBrowseProject: hasAccess, showPermissions: hasAccess },
    }),
  );
  server.use(http.get('*/api/navigation/component', componentNavigation));

  return componentNavigation;
}

beforeEach(() => {
  // Lost access is the state most cases below are about; the others state their own.
  mockProjectAccess(false);
});

afterEach(() => {
  server.resetHandlers();
  mockCanCreateProjects = true;
});

const ui = {
  accessLookupComplete: byText('Access lookup complete'),
  actionsButton: byRole('button', {
    name: `onboarding_dashboard.projects.actions.label.${PROJECT_KEY}`,
  }),
  permissionPopover: byText('onboarding_dashboard.journey.permission_required.description'),
  configureCiAction: byRole('menuitem', {
    // Opens in a new tab, so its accessible name also carries the new-tab hint.
    name: /^onboarding_dashboard\.projects\.action\.configure_ci/,
  }),
  // The only entry that leaves the app, so its accessible name also carries the new-tab hint.
  howToRunNewScanAction: byRole('menuitem', {
    name: /^onboarding_dashboard\.projects\.action\.how_to_run_new_scan/,
  }),
  rerunAutomaticAnalysisAction: byRole('menuitem', {
    name: 'onboarding_dashboard.projects.action.rerun_automatic_analysis',
  }),
  checkingAccessAction: byRole('menuitem', {
    name: 'onboarding_dashboard.projects.action.checking_access',
  }),
  addAnalysisTokenAction: byRole('menuitem', {
    name: /^onboarding_dashboard\.projects\.action\.add_analysis_token/,
  }),
  restoreAccessAction: byRole('menuitem', {
    name: 'onboarding_dashboard.projects.action.restore_access',
  }),
  bindProjectAction: byRole('menuitem', {
    name: 'onboarding_dashboard.projects.action.bind_project',
  }),

  restoreAccessModal: byRole('dialog', { name: 'global_permissions.restore_access' }),
  restoreAccessCancel: byRole('dialog', { name: 'global_permissions.restore_access' }).byRole(
    'button',
    { name: 'cancel' },
  ),
  restoreAccessConfirm: byRole('dialog', { name: 'global_permissions.restore_access' }).byRole(
    'button',
    { name: 'onboarding_dashboard.projects.action.restore_access' },
  ),
  restoreAccessSuccess: byText('onboarding_dashboard.projects.action.restore_access.success'),
  rerunSuccess: byText('onboarding_dashboard.projects.action.rerun_automatic_analysis.success'),
  rerunNotEligible: byText(
    'onboarding_dashboard.projects.action.rerun_automatic_analysis.not_eligible',
  ),
};

/**
 * How many times a single "Re-run automatic analysis" click runs: once on the products that support
 * automatic analysis, never on the others, where the menu drops the entry rather than offer a dead
 * one. Resolved here so the tests below stay free of product branching.
 */
const EXPECTED_AUTOMATIC_ANALYSIS_RUNS = IS_AUTOMATIC_ANALYSIS_SUPPORTED ? 1 : 0;

/**
 * Activates the "Re-run automatic analysis" entry. The entry is looked up as a list so that the
 * products dropping it simply have nothing to click.
 */
async function clickRerunAutomaticAnalysis(user: UserEvent) {
  await Promise.all(
    ui.rerunAutomaticAnalysisAction.queryAll().map(async (rerunAction) => user.click(rerunAction)),
  );
}

function ProjectAccessLookupStatus() {
  const { isSuccess } = useComponentConfigurationQuery(PROJECT_KEY, { enabled: false });

  return isSuccess ? <span>Access lookup complete</span> : null;
}

/**
 * Renders the cell inside a bare table rather than the whole dashboard: the menu contents only
 * depend on the project, so the tables and the overview would just be dead weight.
 */
function renderProjectRowActionsCell(
  project = AUTOSCANNED_PROJECT,
  ciStatus?: CiConfigurationProjectStatus,
) {
  return renderWithRouter(
    <Table ariaLabel="onboarding_dashboard.projects.title" gridTemplate="1fr auto">
      <Table.Body>
        <Table.Row>
          <Table.Cell>
            {project.name}

            <ProjectAccessLookupStatus />
          </Table.Cell>

          <ProjectRowActionsCell ciStatus={ciStatus} project={project} />
        </Table.Row>
      </Table.Body>
    </Table>,
    {
      // "Restore access" grants permissions to the current user. SQ-Cloud renders signed in by
      // default, SQ-Server anonymous, so the user is set explicitly.
      initialCurrentUser: mockLoggedInUser({ login: CURRENT_USER_LOGIN }),
    },
  );
}

it('links an autoscanned project to its CI setup page, in a new tab', async () => {
  mockProjectAccess(true);
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());

  // "Configure CI analysis" leads to the product's own analysis setup page for that project.
  expect(await ui.configureCiAction.find()).toHaveAttribute(
    'href',
    `${getProjectCiConfigurationUrl(PROJECT_KEY).pathname}?id=${PROJECT_KEY}`,
  );
  expect(ui.configureCiAction.get()).toHaveAttribute('target', '_blank');
});

it('holds the slot of the CI setup entry with a placeholder until the access lookup answers', async () => {
  let answerLookup: VoidFunction = () => undefined;
  const lookupAnswered = new Promise<void>((resolve) => {
    answerLookup = resolve;
  });
  server.use(
    http.get('*/api/navigation/component', async () => {
      await lookupAnswered;
      return HttpResponse.json({
        configuration: { canBrowseProject: true, showPermissions: true },
      });
    }),
  );
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());

  // Until the answer is known, a placeholder holds the slot: nothing that can lead a reader who
  // lost access to a refusal, and nothing that is swapped for another entry later.
  expect(await ui.checkingAccessAction.find()).toHaveAttribute('aria-disabled', 'true');
  expect(ui.configureCiAction.query()).not.toBeInTheDocument();

  answerLookup();

  await waitFor(() => {
    expect(ui.configureCiAction.get()).toHaveAttribute(
      'href',
      `${getProjectCiConfigurationUrl(PROJECT_KEY).pathname}?id=${PROJECT_KEY}`,
    );
  });
  expect(ui.checkingAccessAction.query()).not.toBeInTheDocument();
});

it('offers to restore access instead of configuring CI when the reader lost access', async () => {
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());

  // The CI setup page would refuse a reader without access, so only the way back in is offered.
  expect(await ui.restoreAccessAction.find()).toBeInTheDocument();
  expect(ui.configureCiAction.query()).not.toBeInTheDocument();
});

it('sends an unbound project that was never scanned to its binding settings', async () => {
  const { user } = renderProjectRowActionsCell(UNBOUND_PROJECT);

  await user.click(ui.actionsButton.get());

  // The settings category is product-specific, so it comes from the adapter rather than a literal.
  expect(await ui.bindProjectAction.find()).toHaveAttribute(
    'href',
    `/project/settings?id=${PROJECT_KEY}&category=${PROJECT_ALM_BINDING_SETTINGS_CATEGORY}`,
  );
});

it('offers no binding shortcut for a project that is already bound to a repository', async () => {
  mockProjectAccess(true);
  const { user } = renderProjectRowActionsCell({
    ...UNBOUND_PROJECT,
    alm: OnboardingDevopsPlatform.Github,
  });

  await user.click(ui.actionsButton.get());

  // Same never-scanned menu as above, minus the entry: binding it again would be a dead end.
  expect(await ui.configureCiAction.find()).toBeInTheDocument();
  expect(ui.bindProjectAction.query()).not.toBeInTheDocument();
});

it('sends a project scanned by a CI pipeline to the scan documentation', async () => {
  const { user } = renderProjectRowActionsCell({
    ...AUTOSCANNED_PROJECT,
    analysisMode: OnboardingProjectAnalysisMode.Ci,
  });

  await user.click(ui.actionsButton.get());

  expect(await ui.howToRunNewScanAction.find()).toHaveAttribute(
    'href',
    expect.stringContaining(SharedDocLink.CIAnalysisSetup),
  );

  // The documentation lives outside the app, so the entry opens in a new tab.
  expect(ui.howToRunNewScanAction.get()).toHaveAttribute('target', '_blank');
});

it('grants the current user browse and administer permission on confirmation', async () => {
  const grantedPermissions: string[] = [];
  server.use(
    http.post('*/api/permissions/add_user', async ({ request }) => {
      const body = new URLSearchParams(await request.text());
      grantedPermissions.push(
        [body.get('login'), body.get('projectKey'), body.get('permission')].join('/'),
      );

      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  await user.click(await ui.restoreAccessAction.find());

  // Restoring access changes permissions, so it asks first.
  expect(await ui.restoreAccessModal.find()).toBeInTheDocument();
  expect(grantedPermissions).toEqual([]);

  await user.click(ui.restoreAccessConfirm.get());

  expect(await ui.restoreAccessSuccess.find()).toBeInTheDocument();
  expect([...grantedPermissions].sort()).toEqual([
    `${CURRENT_USER_LOGIN}/${PROJECT_KEY}/admin`,
    `${CURRENT_USER_LOGIN}/${PROJECT_KEY}/user`,
  ]);
  await waitFor(() => {
    expect(ui.restoreAccessModal.query()).not.toBeInTheDocument();
  });
});

it('leaves the permissions untouched when the restore access modal is dismissed', async () => {
  const grantPermission = jest.fn(() => new HttpResponse(null, { status: 204 }));
  server.use(http.post('*/api/permissions/add_user', grantPermission));
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  await user.click(await ui.restoreAccessAction.find());
  await user.click(await ui.restoreAccessCancel.find());

  await waitFor(() => {
    expect(ui.restoreAccessModal.query()).not.toBeInTheDocument();
  });
  expect(grantPermission).not.toHaveBeenCalled();
});

it('leaves the permissions untouched when the restore access modal is closed with Escape', async () => {
  const grantPermission = jest.fn(() => new HttpResponse(null, { status: 204 }));
  server.use(http.post('*/api/permissions/add_user', grantPermission));
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  await user.click(await ui.restoreAccessAction.find());
  expect(await ui.restoreAccessModal.find()).toBeInTheDocument();

  // Closing the modal on its own terms, rather than through the cancel button.
  await user.keyboard('{Escape}');

  await waitFor(() => {
    expect(ui.restoreAccessModal.query()).not.toBeInTheDocument();
  });
  expect(grantPermission).not.toHaveBeenCalled();
});

it('offers no way to restore access to a project the reader can still browse', async () => {
  const componentNavigation = mockProjectAccess(true);
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  expect(await ui.configureCiAction.find()).toBeInTheDocument();

  await waitFor(() => {
    expect(componentNavigation).toHaveBeenCalled();
  });

  expect(ui.restoreAccessAction.query()).not.toBeInTheDocument();
});

it('offers no way to restore access when the access lookup fails', async () => {
  // Unknown access is not lost access: a refused lookup leaves the menu with the entries that need
  // no answer, rather than an action whose outcome cannot be predicted.
  const componentNavigation = jest.fn(() => new HttpResponse(null, { status: 403 }));
  server.use(http.get('*/api/navigation/component', componentNavigation));
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  expect(await ui.configureCiAction.find()).toBeInTheDocument();

  await waitFor(() => {
    expect(componentNavigation).toHaveBeenCalled();
  });

  expect(ui.restoreAccessAction.query()).not.toBeInTheDocument();
  // Nor is the CI setup held back: only lost access hides it.
  await waitFor(() => {
    expect(ui.configureCiAction.get()).toHaveAttribute('href');
  });
});

it('checks the access of the reader only once the menu is opened', async () => {
  const componentNavigation = mockProjectAccess(false);
  const { user } = renderProjectRowActionsCell();

  // A table page renders one cell per project, so the check must not cost a request per row.
  expect(componentNavigation).not.toHaveBeenCalled();

  await user.click(ui.actionsButton.get());

  expect(await ui.restoreAccessAction.find()).toBeInTheDocument();
});

describe('looking the access up ahead of the menu', () => {
  it.each([
    [
      'hovers the trigger',
      (user: UserEvent) => user.hover(ui.actionsButton.get()),
      (user: UserEvent) => user.click(ui.actionsButton.get()),
    ],
    [
      'focuses the trigger with the keyboard',
      (user: UserEvent) => user.tab(),
      (user: UserEvent) => user.keyboard('{Enter}'),
    ],
  ])(
    'starts when the reader %s, so that the menu opens on the right entry',
    async (_, reach, openMenu) => {
      const componentNavigation = mockProjectAccess(false);
      const { user } = renderProjectRowActionsCell();
      expect(componentNavigation).not.toHaveBeenCalled();

      await reach(user);
      await ui.accessLookupComplete.find();
      expect(componentNavigation).toHaveBeenCalledTimes(1);

      await openMenu(user);

      // Right away, with no placeholder to wait out.
      expect(ui.restoreAccessAction.get()).toBeInTheDocument();
      expect(ui.checkingAccessAction.query()).not.toBeInTheDocument();
      expect(ui.configureCiAction.query()).not.toBeInTheDocument();
    },
  );

  it('opens on the CI setup entry straight away for a reader with access', async () => {
    const componentNavigation = mockProjectAccess(true);
    const { user } = renderProjectRowActionsCell();

    await user.hover(ui.actionsButton.get());
    await ui.accessLookupComplete.find();
    await user.click(ui.actionsButton.get());

    expect(ui.configureCiAction.get()).toHaveAttribute('href');
    expect(ui.checkingAccessAction.query()).not.toBeInTheDocument();
    expect(ui.restoreAccessAction.query()).not.toBeInTheDocument();
    expect(componentNavigation).toHaveBeenCalledTimes(1);
  });
});

describe('the analysis token entry of a merged request', () => {
  it.each([
    ['GitLab', OnboardingDevopsPlatform.Gitlab, 'GITLAB', SharedDocLink.CIAnalysisTokenGitLab],
    ['GitHub', OnboardingDevopsPlatform.Github, 'GITHUB', SharedDocLink.CIAnalysisTokenGitHub],
  ] as const)('leads to the %s guide', async (_, alm, provider, docLink) => {
    mockProjectAccess(true);
    const { user } = renderProjectRowActionsCell(
      { ...UNBOUND_PROJECT, alm },
      {
        mergeRequestUrl: 'https://example.com/acme/identity-lib/pull/1',
        projectKey: PROJECT_KEY,
        provider,
        state: CiConfigurationMergeRequestState.Merged,
      },
    );

    await user.click(ui.actionsButton.get());

    expect(await ui.addAnalysisTokenAction.find()).toHaveAttribute(
      'href',
      expect.stringContaining(docLink),
    );
    expect(ui.addAnalysisTokenAction.get()).toHaveAttribute('target', '_blank');
  });
});

it('triggers a new automatic analysis, on the products that run one', async () => {
  const eligibilityCheck = jest.fn(
    (_info: { request: Request }) => new HttpResponse(null, { status: 202 }),
  );
  server.use(http.get('*/api/autoscan/eligibility', eligibilityCheck));
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  expect(await ui.restoreAccessAction.find()).toBeInTheDocument();

  // Automatic analysis is a SQ-Cloud feature: rather than offer a dead entry, SQ-Server drops it.
  expect(ui.rerunAutomaticAnalysisAction.queryAll()).toHaveLength(EXPECTED_AUTOMATIC_ANALYSIS_RUNS);

  await clickRerunAutomaticAnalysis(user);

  // Asking for a fresh eligibility check is what starts a new automatic analysis. It is silent by
  // design, so the outcome is reported by the row itself.
  await waitFor(() => {
    expect(eligibilityCheck).toHaveBeenCalledTimes(EXPECTED_AUTOMATIC_ANALYSIS_RUNS);
  });
  await waitFor(() => {
    expect(ui.rerunSuccess.queryAll()).toHaveLength(EXPECTED_AUTOMATIC_ANALYSIS_RUNS);
  });
  for (const [{ request }] of eligibilityCheck.mock.calls) {
    expect(new URL(request.url).searchParams.get('ignoreCache')).toBe('true');
  }
});

it('does not claim an analysis started when the project is not eligible', async () => {
  server.use(http.get('*/api/autoscan/eligibility', () => HttpResponse.json({ eligible: false })));
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());
  expect(await ui.restoreAccessAction.find()).toBeInTheDocument();

  await clickRerunAutomaticAnalysis(user);

  // The eligibility check answers 200 even when it refuses the project, so a resolved request is
  // not enough to report a success.
  await waitFor(() => {
    expect(ui.rerunNotEligible.queryAll()).toHaveLength(EXPECTED_AUTOMATIC_ANALYSIS_RUNS);
  });
  expect(ui.rerunSuccess.query()).not.toBeInTheDocument();
});

it('explains the missing permission when every action of the row needs it', async () => {
  mockCanCreateProjects = false;
  const componentNavigation = mockProjectAccess(false);
  const { user } = renderProjectRowActionsCell();

  await user.click(ui.actionsButton.get());

  // Every entry of an autoscanned project needs the permission, so the menu would be empty: the
  // trigger explains why instead of opening nothing.
  expect(await ui.permissionPopover.find()).toBeInTheDocument();
  expect(ui.configureCiAction.query()).not.toBeInTheDocument();
  expect(ui.rerunAutomaticAnalysisAction.query()).not.toBeInTheDocument();
  expect(ui.restoreAccessAction.query()).not.toBeInTheDocument();

  // Its answer could not put the dropped entry back, so it is never asked for.
  expect(componentNavigation).not.toHaveBeenCalled();
});

it('drops the binding shortcut when the user cannot create projects', async () => {
  mockCanCreateProjects = false;
  const { user } = renderProjectRowActionsCell(UNBOUND_PROJECT);

  await user.click(ui.actionsButton.get());

  // Project settings are administered, not merely read, so the entry would land on a refusal.
  expect(await ui.permissionPopover.find()).toBeInTheDocument();
  expect(ui.bindProjectAction.query()).not.toBeInTheDocument();
});

it('offers no actions menu for a project with nothing to act on', () => {
  // A scanned project with no CI/automatic analysis mode has no remediation action, and its name
  // already links to the project.
  renderProjectRowActionsCell({
    ...AUTOSCANNED_PROJECT,
    analysisMode: OnboardingProjectAnalysisMode.None,
  });

  expect(ui.actionsButton.query()).not.toBeInTheDocument();
});

it('opens the dropdown normally when the user lacks permission but the project has no permission-gated actions', async () => {
  mockCanCreateProjects = false;
  // A CI-scanned project only offers "How to run a new scan", which needs no permission.
  const { user } = renderProjectRowActionsCell({
    ...AUTOSCANNED_PROJECT,
    analysisMode: OnboardingProjectAnalysisMode.Ci,
  });

  await user.click(ui.actionsButton.get());

  expect(await ui.howToRunNewScanAction.find()).toBeInTheDocument();
  expect(ui.permissionPopover.query()).not.toBeInTheDocument();
});
