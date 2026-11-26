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

import userEvent from '@testing-library/user-event';
import { useBindingSettingsUrl } from '~adapters/helpers/useBindingSettingsUrl';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { useCreateDevopsConfigurationUrl } from '~adapters/helpers/useCreateDevopsConfigurationUrl';
import { useEditPermissionsUrl } from '~adapters/helpers/useEditPermissionsUrl';
import { useOnboardingCurrentBinding } from '~adapters/helpers/useOnboardingCurrentBinding';
import { useOnboardingDevopsConfigurations } from '~adapters/helpers/useOnboardingDevopsConfigurations';
import { useCurrentUser } from '~adapters/helpers/users';
import { mockLoggedInUser } from '~shared/helpers/mocks/users';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byRole, byTestId, byText } from '~shared/helpers/testSelector';
import {
  JourneyLevel,
  JourneyState,
  JourneyStep,
  OnboardingDevopsConfigurations,
  OnboardingDevopsPlatform,
} from '~shared/types/onboarding';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { DetailPanel } from '../DetailPanel';

// Both the binding settings destination and the bound organization names come from the product
// (SQS has no organizations at all), so the shared panel test pins them to stubs. What each product
// actually resolves is covered by its own adapter test.
const BINDING_SETTINGS_URL = { pathname: '/binding-settings', search: '?category=binding' };
const CREATE_CONFIGURATION_URL = { pathname: '/create-configuration', search: '?category=devops' };
const CURRENT_BINDING = { devopsOrganizationName: 'acme-devops', organizationName: 'Acme' };

// No per-platform split is what keeps the current-binding view rather than the breakdown.
const SINGLE_BINDING_PRODUCT: OnboardingDevopsConfigurations = { byPlatform: undefined };

const MULTI_CONFIGURATION_PRODUCT: OnboardingDevopsConfigurations = {
  byPlatform: [
    { count: 4, platform: OnboardingDevopsPlatform.Github },
    { count: 1, platform: OnboardingDevopsPlatform.Gitlab },
  ],
};

const mockTrackActionSelected = jest.fn<undefined, [unknown]>();

jest.mock('~adapters/helpers/useOnboardingDashboardTelemetry', () => ({
  useOnboardingDashboardTelemetry: () => ({
    trackActionBlocked: jest.fn(),
    trackActionSelected: mockTrackActionSelected,
    trackFilterChanged: jest.fn(),
    trackImportRequested: jest.fn(),
    trackStepSelected: jest.fn(),
    trackViewed: jest.fn(),
  }),
}));

jest.mock('~adapters/helpers/useBindingSettingsUrl', () => ({
  useBindingSettingsUrl: jest.fn(),
}));

jest.mock('~adapters/helpers/useCreateDevopsConfigurationUrl', () => ({
  useCreateDevopsConfigurationUrl: jest.fn(),
}));

jest.mock('~adapters/helpers/useOnboardingCurrentBinding', () => ({
  useOnboardingCurrentBinding: jest.fn(),
}));

jest.mock('~adapters/helpers/useOnboardingDevopsConfigurations', () => ({
  useOnboardingDevopsConfigurations: jest.fn(),
}));

// SQS gates the import CTA on the Create Projects permission; SQC has no such concept and never
// reads this. Pinned to a permitted user so this shared test isn't exercising that permission
// check — the SQS adapter has its own test for the unpermitted case.
jest.mock('~adapters/helpers/users', () => ({
  useCurrentUser: jest.fn(),
}));

// The "View details" modal reads product-specific configurations and bound-project counts; this
// panel test only asserts that the link opens it. DOP settings answer `null`, as on SQ-Cloud: an
// empty list means "no listable platform" and would hide the import-repositories modal triggers.
jest.mock('~adapters/queries/onboarding', () => ({
  useOnboardingBoundProjectCountsQuery: jest.fn().mockReturnValue({ data: {}, isPending: false }),
  useOnboardingDopSettingsQuery: jest.fn().mockReturnValue({ data: null, isPending: false }),
}));

// Where a configuration's actions lead is product-specific, so the row menu is pinned to stubs here.
// The module is mocked, so the product flag is a getter over a mutable value: SQC reports the
// analysis-mode split, SQS (the default here) never does.
let mockIsAutomaticAnalysisSupported = false;
let mockIsCiConfigurationGuideAvailable = true;
jest.mock('~adapters/helpers/onboarding-actions', () => ({
  get IS_AUTOMATIC_ANALYSIS_SUPPORTED() {
    return mockIsAutomaticAnalysisSupported;
  },
  get IS_CI_CONFIGURATION_GUIDE_AVAILABLE() {
    return mockIsCiConfigurationGuideAvailable;
  },
  getDevopsPlatformWebUrl: jest.fn().mockReturnValue(undefined),
  getImportRepositoriesUrl: jest.fn().mockReturnValue(undefined),
  getProjectCiConfigurationUrl: jest.fn().mockReturnValue({ pathname: '/tutorials' }),
}));

jest.mock('~adapters/components/onboarding/ImportRepositoriesExtraCard', () => ({
  ImportRepositoriesExtraCard: ({ isFullyImported }: { isFullyImported: boolean }) => (
    <div data-fully-imported={String(isFullyImported)} data-testid="import-extra-card" />
  ),
}));

jest.mock('~adapters/helpers/useCanCreateProjects', () => ({
  useCanCreateProjects: jest.fn(),
}));

jest.mock('~adapters/helpers/useEditPermissionsUrl', () => ({
  useEditPermissionsUrl: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockIsAutomaticAnalysisSupported = false;
  mockIsCiConfigurationGuideAvailable = true;

  jest.mocked(useBindingSettingsUrl).mockReturnValue(BINDING_SETTINGS_URL);
  jest.mocked(useCreateDevopsConfigurationUrl).mockReturnValue(CREATE_CONFIGURATION_URL);
  jest.mocked(useOnboardingCurrentBinding).mockReturnValue(CURRENT_BINDING);
  jest.mocked(useOnboardingDevopsConfigurations).mockReturnValue(SINGLE_BINDING_PRODUCT);
  jest.mocked(useCurrentUser).mockReturnValue({
    currentUser: mockLoggedInUser({ permissions: { global: ['provisioning'] } }),
    isLoggedIn: true,
  });
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  jest.mocked(useEditPermissionsUrl).mockReturnValue({ pathname: '/admin/permissions' });
});

// A fully-bound org with imported + analysed repositories (the "everything unlocked" state).
const boundState: JourneyState = {
  activeStep: JourneyStep.Projects,
  analyze: { byMode: null, notImported: 20, notScanned: 7 },
  analyzed: 72,
  analyzedPct: 60,
  configured: 1,
  discovered: 120,
  imported: 48,
  importedPct: 40,
  isBound: true,
  isFullyImported: false,
  level: JourneyLevel.Imported,
  notYetImported: 72,
  overallPct: 80,
  totalProjects: 120,
};

function stateWith(overrides: Partial<JourneyState>): JourneyState {
  return { ...boundState, ...overrides };
}

const unboundState = stateWith({
  activeStep: JourneyStep.Binding,
  configured: 0,
  imported: 0,
  importedPct: 0,
  isBound: false,
  level: JourneyLevel.Unbound,
  notYetImported: 120,
});

const unboundEmptyState = stateWith({
  ...unboundState,
  analyze: { byMode: null, notImported: 0, notScanned: 0 },
  analyzed: 0,
  analyzedPct: 0,
});

const boundNoImportState = stateWith({
  activeStep: JourneyStep.Repositories,
  imported: 0,
  importedPct: 0,
  level: JourneyLevel.BoundNoImport,
  notYetImported: 120,
});

const ui = {
  ciGuideLink: byRole('link', { name: /ci_configuration\.docs\.link/ }),
  bindingTitle: byText('onboarding_dashboard.journey.binding.title'),
  bindingDescription: byText('onboarding_dashboard.journey.binding.description'),
  importTitle: byText('onboarding_dashboard.journey.import.title'),
  analyzeTitle: byText('onboarding_dashboard.journey.analyze.title'),

  // Binding panel
  unboundWithProjectsMessage: byText('onboarding_dashboard.journey.binding.unbound_with_projects'),
  bindCta: byRole('link', { name: 'onboarding_dashboard.journey.binding.bind_cta' }),
  // Same call-to-action in a product that has no destination for it yet: a plain button.
  inertBindCta: byRole('button', { name: 'onboarding_dashboard.journey.binding.bind_cta' }),
  viewCta: byRole('link', { name: 'onboarding_dashboard.journey.binding.view_cta' }),
  currentBinding: byText('onboarding_dashboard.journey.binding.current'),
  boundOrgName: byText('Acme'),
  boundDevopsOrgName: byText('acme-devops'),
  configuredLabel: byText('onboarding_dashboard.journey.binding.configured_label'),
  viewDetails: byRole('button', { name: 'onboarding_dashboard.journey.binding.view_details' }),
  configurationsModal: byRole('dialog', {
    name: 'onboarding_dashboard.journey.binding.modal.title',
  }),
  githubLegend: byText('alm.github'),
  gitlabLegend: byText('alm.gitlab'),
  azureLegend: byText('alm.azure'),

  // Animation
  detailPanelContent: byTestId('detail-panel-content'),

  // Import panel
  extraCard: byTestId('import-extra-card'),
  importCta: byRole('button', { name: 'onboarding_dashboard.journey.import.cta' }),
  viewAllRepositories: byRole('button', { name: 'onboarding_dashboard.journey.import.view_all' }),
  importRepositoriesModal: byRole('dialog', {
    name: 'onboarding_dashboard.journey.import.modal.title',
  }),
  importedLegend: byText('onboarding_dashboard.journey.import.legend.imported'),
  importedCenterLabel: byText('onboarding_dashboard.journey.import.imported_label'),
  notImportedLegend: byText('onboarding_dashboard.journey.import.legend.not_imported'),

  // Permission
  permissionDescription: byText('onboarding_dashboard.journey.permission_required.description'),

  // Analyze panel
  analyzedLegend: byText('onboarding_dashboard.journey.analyze.legend.analyzed'),
  analyzedCenterLabel: byText('onboarding_dashboard.journey.analyze.analyzed_label'),
  ciScanLegend: byText('onboarding_dashboard.journey.analyze.legend.ci_scan'),
  autoscanLegend: byText('onboarding_dashboard.journey.analyze.legend.autoscan'),
  otherAnalysisLegend: byText('onboarding_dashboard.journey.analyze.legend.other_analysis'),
  notScannedLegend: byText('onboarding_dashboard.journey.analyze.legend.not_scanned'),
  notImportedAnalyzeLegend: byText('onboarding_dashboard.journey.analyze.legend.not_imported'),
  notScannedCta: byRole('button', { name: 'onboarding_dashboard.journey.analyze.not_scanned.cta' }),
  importRowCta: byRole('button', { name: 'onboarding_dashboard.journey.analyze.not_imported.cta' }),
  notScannedCount: byText('onboarding_dashboard.journey.analyze.projects_count.7'),
  notScannedRowTitle: byText('onboarding_dashboard.journey.analyze.not_scanned.title'),
  notImportedRowTitle: byText('onboarding_dashboard.journey.analyze.not_imported.title'),
  notImportedCount: byText('onboarding_dashboard.journey.analyze.repositories_count.20'),

  donutStepCount: byText(/^onboarding_dashboard\.journey\.step\.count/),
};

function renderPanel(
  selectedStep: JourneyStep,
  state: JourneyState,
  onSelectStep: (step: JourneyStep) => void = jest.fn(),
) {
  return renderWithRouter(
    <DetailPanel onSelectStep={onSelectStep} selectedStep={selectedStep} state={state} />,
  );
}

it.each([
  [JourneyStep.Binding, ui.bindingTitle],
  [JourneyStep.Repositories, ui.importTitle],
  [JourneyStep.Projects, ui.analyzeTitle],
])('routes the "%s" step to its own panel', (step, expectedTitle) => {
  renderPanel(step, boundState);

  expect(expectedTitle.get()).toBeInTheDocument();
});

it('renders the unbound binding panel with only the bind call-to-action', () => {
  renderPanel(JourneyStep.Binding, unboundState);

  // The wording does not change with the bound state.
  expect(ui.bindingTitle.get()).toBeInTheDocument();
  expect(ui.bindingDescription.get()).toBeInTheDocument();

  // The call-to-action navigates to the product's DevOps configuration page.
  expect(ui.bindCta.get()).toHaveAttribute('href', '/create-configuration?category=devops');

  // The current-binding row and its controls only exist once the org is bound.
  expect(ui.currentBinding.query()).not.toBeInTheDocument();
  expect(ui.viewCta.query()).not.toBeInTheDocument();
});

it.each([
  ['analyzed projects', unboundState],
  [
    'only projects never analyzed',
    stateWith({
      ...unboundState,
      analyze: { byMode: null, notImported: 0, notScanned: 4 },
      analyzed: 0,
      analyzedPct: 0,
    }),
  ],
])('explains what still works when an unbound organization already has %s', (_, state) => {
  renderPanel(JourneyStep.Binding, state);

  expect(ui.unboundWithProjectsMessage.get()).toBeInTheDocument();
  expect(ui.bindCta.get()).toBeInTheDocument();
});

it.each([
  ['an unbound organization without projects', unboundEmptyState],
  ['a bound organization', boundState],
])('does not explain the unbound state for %s', (_, state) => {
  renderPanel(JourneyStep.Binding, state);

  expect(ui.unboundWithProjectsMessage.query()).not.toBeInTheDocument();
});

it('sends the bind call-to-action to the binding settings when there is nothing to create', () => {
  jest.mocked(useCreateDevopsConfigurationUrl).mockReturnValue(undefined);

  renderPanel(JourneyStep.Binding, unboundState);

  expect(ui.bindCta.get()).toHaveAttribute('href', '/binding-settings?category=binding');
});

it('keeps the bind call-to-action as an inert button when the product has no destination for it', () => {
  jest.mocked(useCreateDevopsConfigurationUrl).mockReturnValue(undefined);
  jest.mocked(useBindingSettingsUrl).mockReturnValue(undefined);

  renderPanel(JourneyStep.Binding, unboundState);

  // The call-to-action is still offered, it just cannot navigate anywhere yet.
  expect(ui.inertBindCta.get()).not.toHaveAttribute('href');
  expect(ui.bindCta.query()).not.toBeInTheDocument();
});

it('renders the bound binding panel with the current binding and auto-import controls', () => {
  renderPanel(JourneyStep.Binding, boundState);

  expect(ui.bindingTitle.get()).toBeInTheDocument();
  expect(ui.bindingDescription.get()).toBeInTheDocument();

  // Both ends of the binding are named: Sonar organization → DevOps organization.
  expect(ui.currentBinding.get()).toBeInTheDocument();
  expect(ui.boundOrgName.get()).toBeInTheDocument();
  expect(ui.boundDevopsOrgName.get()).toBeInTheDocument();

  // "View binding" links to the product's binding settings page rather than acting as a button.
  expect(ui.viewCta.get()).toHaveAttribute('href', '/binding-settings?category=binding');

  expect(ui.bindCta.get()).toHaveAttribute('href', '/create-configuration?category=devops');

  // Without a per-platform split there is nothing to break down.
  expect(ui.configuredLabel.query()).not.toBeInTheDocument();
  expect(ui.viewDetails.query()).not.toBeInTheDocument();
});

it('drops the create call-to-action once bound on products that cannot add configurations', () => {
  jest.mocked(useCreateDevopsConfigurationUrl).mockReturnValue(undefined);

  renderPanel(JourneyStep.Binding, boundState);

  // Nothing to create and nowhere to create it: only the existing binding is described.
  expect(ui.currentBinding.get()).toBeInTheDocument();
  expect(ui.bindCta.query()).not.toBeInTheDocument();
  expect(ui.inertBindCta.query()).not.toBeInTheDocument();
});

it('renders the configuration breakdown on products that hold several configurations', () => {
  jest.mocked(useOnboardingDevopsConfigurations).mockReturnValue(MULTI_CONFIGURATION_PRODUCT);

  renderPanel(JourneyStep.Binding, stateWith({ configured: 5 }));

  // The donut carries the total from the overview, and one legend entry per configured platform.
  expect(ui.configuredLabel.get()).toBeInTheDocument();
  expect(ui.githubLegend.get()).toBeInTheDocument();
  expect(ui.gitlabLegend.get()).toBeInTheDocument();

  // Platforms with no configuration are left out of the ring and the legend entirely.
  expect(ui.azureLegend.query()).not.toBeInTheDocument();

  // The breakdown is only a summary, so the details live behind a modal rather than a destination.
  expect(ui.viewDetails.get()).not.toHaveAttribute('href');

  // No single binding to describe, so neither the row nor "View binding" is offered.
  expect(ui.bindCta.get()).toBeInTheDocument();
  expect(ui.currentBinding.query()).not.toBeInTheDocument();
  expect(ui.viewCta.query()).not.toBeInTheDocument();
});

it('opens the configuration details from the breakdown', async () => {
  const user = userEvent.setup();
  jest.mocked(useOnboardingDevopsConfigurations).mockReturnValue(MULTI_CONFIGURATION_PRODUCT);

  renderPanel(JourneyStep.Binding, stateWith({ configured: 5 }));

  await user.click(ui.viewDetails.get());

  expect(await ui.configurationsModal.find()).toBeInTheDocument();
});

it.each([
  ['nothing is configured yet', unboundState],
  ['the split is not known yet', stateWith({ configured: 5 })],
])('omits the breakdown when %s', (_, state) => {
  jest.mocked(useOnboardingDevopsConfigurations).mockReturnValue({ byPlatform: [] });

  renderPanel(JourneyStep.Binding, state);

  // An unresolved lookup must not be mistaken for a single-binding product either.
  expect(ui.configuredLabel.query()).not.toBeInTheDocument();
  expect(ui.viewDetails.query()).not.toBeInTheDocument();
  expect(ui.currentBinding.query()).not.toBeInTheDocument();
  expect(ui.viewCta.query()).not.toBeInTheDocument();
  expect(ui.bindCta.get()).toBeInTheDocument();
});

it('omits the current-binding row when the bound organizations are unknown', () => {
  jest.mocked(useOnboardingCurrentBinding).mockReturnValue(undefined);

  renderPanel(JourneyStep.Binding, boundState);

  expect(ui.currentBinding.query()).not.toBeInTheDocument();

  // The link to the binding settings is independent of the names and still renders.
  expect(ui.viewCta.get()).toBeInTheDocument();
});

it('hides the view-binding link when the binding settings page cannot be resolved', () => {
  jest.mocked(useBindingSettingsUrl).mockReturnValue(undefined);

  renderPanel(JourneyStep.Binding, boundState);

  // The rest of the bound panel still renders — only the link is dropped.
  expect(ui.currentBinding.get()).toBeInTheDocument();
  expect(ui.viewCta.query()).not.toBeInTheDocument();
});

it('renders the extra import card inside the import repositories panel', () => {
  renderPanel(JourneyStep.Repositories, boundNoImportState);

  expect(ui.extraCard.get()).toHaveAttribute('data-fully-imported', 'false');
});

it('renders only the not-imported donut segment before any repository is imported', async () => {
  renderPanel(JourneyStep.Repositories, boundNoImportState);

  // With nothing imported the "Imported" donut segment is omitted; only "Not imported" remains.
  expect(ui.notImportedLegend.get()).toBeInTheDocument();
  expect(ui.importedLegend.query()).not.toBeInTheDocument();

  // The centre still names what the percentage measures, even with no "Imported" segment.
  expect(ui.importedCenterLabel.get()).toBeInTheDocument();

  expect(await ui.importCta.find()).toBeInTheDocument();
});

it('renders both donut segments once repositories are imported', async () => {
  renderPanel(JourneyStep.Repositories, boundState);

  expect(await ui.importCta.find()).toBeInTheDocument();

  // Both donut segments are present once something is imported.
  expect(ui.importedLegend.get()).toBeInTheDocument();
  expect(ui.notImportedLegend.get()).toBeInTheDocument();

  // The ring centre reads "<pct>% / Imported", matching the DevOps-configurations donut, rather
  // than the "<imported> / <discovered>" count it used to show.
  expect(ui.importedCenterLabel.get()).toBeInTheDocument();
  expect(ui.donutStepCount.query()).not.toBeInTheDocument();
});

it('hides the import button once there is nothing left to import', () => {
  renderPanel(
    JourneyStep.Repositories,
    stateWith({ importedPct: 100, isFullyImported: true, notYetImported: 0 }),
  );

  expect(ui.extraCard.get()).toHaveAttribute('data-fully-imported', 'true');
  expect(ui.importCta.query()).not.toBeInTheDocument();
});

it('keeps the import button when discovery is unavailable and the count falls back to zero', async () => {
  renderPanel(
    JourneyStep.Repositories,
    stateWith({ discovered: 0, isFullyImported: false, notYetImported: 0 }),
  );

  expect(ui.extraCard.get()).toHaveAttribute('data-fully-imported', 'false');
  expect(await ui.importCta.find()).toBeInTheDocument();
});

it('shows the permission popover when the user lacks permission and clicks the bind CTA', async () => {
  jest.mocked(useCanCreateProjects).mockReturnValue(false);
  const { user } = renderPanel(JourneyStep.Binding, unboundState);

  await user.click(ui.inertBindCta.get());

  expect(await ui.permissionDescription.find()).toBeInTheDocument();
});

it('shows the permission popover instead of the repositories modal when the user lacks permission and clicks "View all"', async () => {
  jest.mocked(useCanCreateProjects).mockReturnValue(false);
  const { user } = renderPanel(JourneyStep.Repositories, boundState);

  await user.click(ui.viewAllRepositories.get());

  expect(await ui.permissionDescription.find()).toBeInTheDocument();
  expect(ui.importRepositoriesModal.query()).not.toBeInTheDocument();
});

it('shows the permission popover when the user lacks permission and clicks the configure projects CTA', async () => {
  jest.mocked(useCanCreateProjects).mockReturnValue(false);
  const { user } = renderPanel(JourneyStep.Projects, boundState);

  await user.click(ui.notScannedCta.get());

  expect(await ui.permissionDescription.find()).toBeInTheDocument();
});

it('renders the analyze panel with its three legend entries and two action rows', async () => {
  renderPanel(JourneyStep.Projects, boundState);

  // Donut legend — the overview reports these three cohorts (analyzed is omitted when zero).
  expect(ui.analyzedLegend.get()).toBeInTheDocument();
  expect(ui.notScannedLegend.get()).toBeInTheDocument();
  expect(ui.notImportedAnalyzeLegend.get()).toBeInTheDocument();

  // The ring centre reads "<pct>% / Analyzed" instead of an "<analyzed> / <total>" count.
  expect(ui.analyzedCenterLabel.get()).toBeInTheDocument();
  expect(ui.donutStepCount.query()).not.toBeInTheDocument();

  // Two action rows, each with its own CTA...
  expect(ui.notScannedCta.get()).toBeInTheDocument();
  expect(await ui.importRowCta.find()).toBeInTheDocument();

  // ...and the cohort counts land on the matching row.
  expect(ui.notScannedCount.get()).toBeInTheDocument();
  expect(ui.notImportedCount.get()).toBeInTheDocument();
});

it('offers the guide to set up CI for many projects with the analyze panel', async () => {
  const { user } = renderPanel(JourneyStep.Projects, boundState);

  const link = ui.ciGuideLink.get();
  expect(link).toHaveAttribute('href', expect.stringContaining('/project-coverage/'));
  expect(link).toHaveAttribute('target', '_blank');

  await user.click(link);

  expect(mockTrackActionSelected).toHaveBeenCalledWith(
    expect.objectContaining({ action: OnboardingDashboardAction.OpenCiConfigurationDocs }),
  );
});

it('does not offer the guide where the documentation has none, as on SonarQube Cloud', () => {
  mockIsCiConfigurationGuideAvailable = false;

  renderPanel(JourneyStep.Projects, boundState);

  expect(ui.ciGuideLink.query()).not.toBeInTheDocument();
});

it('hides the analyze row CTAs once their cohorts are empty', () => {
  renderPanel(
    JourneyStep.Projects,
    stateWith({
      analyze: { byMode: null, notImported: 0, notScanned: 0 },
      isFullyImported: true,
      notYetImported: 0,
    }),
  );

  expect(ui.notScannedRowTitle.get()).toBeInTheDocument();
  expect(ui.notImportedRowTitle.get()).toBeInTheDocument();
  expect(ui.notScannedCta.query()).not.toBeInTheDocument();
  expect(ui.importRowCta.query()).not.toBeInTheDocument();
});

it('keeps the analyze row import CTA while there is still something to import', async () => {
  renderPanel(
    JourneyStep.Projects,
    stateWith({ analyze: { byMode: null, notImported: 20, notScanned: 0 } }),
  );

  expect(await ui.importRowCta.find()).toBeInTheDocument();
  expect(ui.notScannedCta.query()).not.toBeInTheDocument();
});

describe('height animation', () => {
  it('starts a CSS height transition when switching steps', () => {
    jest.useFakeTimers();

    const { rerender } = renderPanel(JourneyStep.Binding, boundState);

    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Repositories}
        state={boundState}
      />,
    );

    // The timeout fallback finalizes the animation after 350 ms.
    jest.advanceTimersByTime(400);

    // Content for the new step is visible after the animation completes.
    expect(ui.importTitle.get()).toBeInTheDocument();

    jest.useRealTimers();
  });

  it('skips the transition when prefers-reduced-motion is set', () => {
    jest.mocked(window.matchMedia).mockReturnValueOnce({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    });

    const { rerender } = renderPanel(JourneyStep.Binding, boundState);

    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Repositories}
        state={boundState}
      />,
    );

    // No animation starts — content is immediately available.
    expect(ui.importTitle.get()).toBeInTheDocument();
  });

  it('cleans up timer and listener when unmounted during an animation', () => {
    jest.useFakeTimers();

    const { rerender, unmount } = renderPanel(JourneyStep.Binding, boundState);

    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Repositories}
        state={boundState}
      />,
    );

    // Unmounting mid-animation should not throw and should cancel the pending timer.
    expect(() => {
      unmount();
    }).not.toThrow();
    expect(() => {
      jest.advanceTimersByTime(400);
    }).not.toThrow();

    jest.useRealTimers();
  });

  it('finalizes the animation when transitionend fires for the height property', () => {
    jest.useFakeTimers();

    const { rerender } = renderPanel(JourneyStep.Binding, boundState);

    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Repositories}
        state={boundState}
      />,
    );

    const animatedEl = ui.detailPanelContent.get();

    // Non-height property: the if-guard is false, finalize is not called (false branch).
    animatedEl.dispatchEvent(
      Object.assign(new Event('transitionend'), { propertyName: 'opacity' }),
    );

    // Height property: the if-guard is true, finalize runs early without the timeout (lines 92–93).
    animatedEl.dispatchEvent(Object.assign(new Event('transitionend'), { propertyName: 'height' }));

    expect(ui.importTitle.get()).toBeInTheDocument();
    jest.useRealTimers();
  });

  it('starts from the current animated height when interrupted mid-animation', () => {
    jest.useFakeTimers();

    const { rerender } = renderPanel(JourneyStep.Binding, boundState);

    // First animation: Binding → Repositories. el.style.height is set to an explicit px value.
    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Repositories}
        state={boundState}
      />,
    );

    // Second animation before the first completes: Repositories → Projects.
    // el.style.height is still a px value ('0px'), so the interrupted-animation branch
    // on the fromHeight calculation (line 70's true branch) is exercised.
    rerender(
      <DetailPanel
        onSelectStep={jest.fn()}
        selectedStep={JourneyStep.Projects}
        state={boundState}
      />,
    );

    jest.advanceTimersByTime(400);

    expect(ui.analyzeTitle.get()).toBeInTheDocument();
    jest.useRealTimers();
  });
});

it('omits the analyzed legend entry when nothing has been analyzed', () => {
  renderPanel(JourneyStep.Projects, stateWith({ analyzed: 0, analyzedPct: 0 }));

  expect(ui.analyzedLegend.query()).not.toBeInTheDocument();
  expect(ui.notScannedLegend.get()).toBeInTheDocument();
  expect(ui.notImportedAnalyzeLegend.get()).toBeInTheDocument();

  // The centre still names what the percentage measures, even with no "Analyzed" segment.
  expect(ui.analyzedCenterLabel.get()).toBeInTheDocument();
});

it('omits the analyzed legend when the reported counts leave no room for it', () => {
  renderPanel(
    JourneyStep.Projects,
    stateWith({
      analyze: { byMode: null, notImported: 100, notScanned: 20 },
      analyzed: 5,
      totalProjects: 120,
    }),
  );

  expect(ui.analyzedLegend.query()).not.toBeInTheDocument();
  expect(ui.notScannedLegend.get()).toBeInTheDocument();
});

it('does not cap the analyzed segment when totalProjects is unusable (discovery unavailable)', () => {
  renderPanel(
    JourneyStep.Projects,
    stateWith({
      analyze: { byMode: null, notImported: 0, notScanned: 2 },
      analyzed: 4,
      totalProjects: 0,
    }),
  );

  expect(ui.analyzedLegend.get()).toBeInTheDocument();
  expect(ui.notScannedLegend.get()).toBeInTheDocument();
});

describe('analyzed segment split by analysis mode', () => {
  // boundState: 72 analyzed, 7 not scanned, 20 not imported, 120 projects in total.
  function renderSplit(byMode: { automatic: number; ci: number } | null, overrides = {}) {
    renderPanel(
      JourneyStep.Projects,
      stateWith({ analyze: { byMode, notImported: 20, notScanned: 7 }, ...overrides }),
    );
  }

  it('shows CI scan, Autoscan and Other analysis instead of Analyzed on SQC', () => {
    mockIsAutomaticAnalysisSupported = true;
    renderSplit({ automatic: 20, ci: 40 });

    expect(ui.ciScanLegend.get()).toBeInTheDocument();
    expect(ui.autoscanLegend.get()).toBeInTheDocument();
    // 72 - 40 - 20 projects are analyzed by a local scanner without CI.
    expect(ui.otherAnalysisLegend.get()).toBeInTheDocument();
    expect(ui.analyzedLegend.query()).not.toBeInTheDocument();
    expect(ui.notScannedLegend.get()).toBeInTheDocument();
    expect(ui.notImportedAnalyzeLegend.get()).toBeInTheDocument();
    expect(ui.analyzedCenterLabel.get()).toBeInTheDocument();
  });

  it('omits Other analysis when the modes add up to the analyzed total', () => {
    mockIsAutomaticAnalysisSupported = true;
    renderSplit({ automatic: 22, ci: 50 });

    expect(ui.ciScanLegend.get()).toBeInTheDocument();
    expect(ui.autoscanLegend.get()).toBeInTheDocument();
    expect(ui.otherAnalysisLegend.query()).not.toBeInTheDocument();
  });

  it('omits the modes that have no project', () => {
    mockIsAutomaticAnalysisSupported = true;
    renderSplit({ automatic: 0, ci: 72 });

    expect(ui.ciScanLegend.get()).toBeInTheDocument();
    expect(ui.autoscanLegend.query()).not.toBeInTheDocument();
    expect(ui.otherAnalysisLegend.query()).not.toBeInTheDocument();
  });

  it('keeps the single Analyzed entry on SQS even if a split is present', () => {
    mockIsAutomaticAnalysisSupported = false;
    renderSplit({ automatic: 20, ci: 40 });

    expect(ui.analyzedLegend.get()).toBeInTheDocument();
    expect(ui.ciScanLegend.query()).not.toBeInTheDocument();
    expect(ui.autoscanLegend.query()).not.toBeInTheDocument();
    expect(ui.otherAnalysisLegend.query()).not.toBeInTheDocument();
  });

  it('keeps the single Analyzed entry when the backend reports no split', () => {
    mockIsAutomaticAnalysisSupported = true;
    renderSplit(null);

    expect(ui.analyzedLegend.get()).toBeInTheDocument();
    expect(ui.ciScanLegend.query()).not.toBeInTheDocument();
    expect(ui.autoscanLegend.query()).not.toBeInTheDocument();
  });

  it('never shows more than the analyzed total when the modes exceed it', () => {
    mockIsAutomaticAnalysisSupported = true;
    // 60 + 40 > 72 analyzed: CI takes 60, Autoscan only gets the 12 left, nothing is "other".
    renderSplit({ automatic: 40, ci: 60 });

    expect(ui.ciScanLegend.get()).toBeInTheDocument();
    expect(ui.autoscanLegend.get()).toBeInTheDocument();
    expect(ui.otherAnalysisLegend.query()).not.toBeInTheDocument();
  });

  it('drops the later modes when the reported counts leave no room for them', () => {
    mockIsAutomaticAnalysisSupported = true;
    // Only 120 - 100 - 20 = 0 projects of room: no analyzed segment fits at all.
    renderSplit(
      { automatic: 2, ci: 3 },
      {
        analyze: { byMode: { automatic: 2, ci: 3 }, notImported: 100, notScanned: 20 },
        analyzed: 5,
      },
    );

    expect(ui.ciScanLegend.query()).not.toBeInTheDocument();
    expect(ui.autoscanLegend.query()).not.toBeInTheDocument();
    expect(ui.otherAnalysisLegend.query()).not.toBeInTheDocument();
    expect(ui.notScannedLegend.get()).toBeInTheDocument();
  });

  it('ignores negative counts', () => {
    mockIsAutomaticAnalysisSupported = true;
    renderSplit({ automatic: -5, ci: 10 });

    expect(ui.ciScanLegend.get()).toBeInTheDocument();
    expect(ui.autoscanLegend.query()).not.toBeInTheDocument();
    expect(ui.otherAnalysisLegend.get()).toBeInTheDocument();
  });
});
