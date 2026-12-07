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

import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { ComponentProps } from 'react';
import { Route } from 'react-router';
import { mockFlags, resetFeatureFlagMocks } from '~adapters/helpers/feature-flags-test-utils';
import * as branchQueries from '~adapters/queries/branch';
import { DASHBOARDS_NEW_BADGE_EXPIRATION_DATE } from '~feature-dashboards/constants';
import { registerServiceMocks, resetServiceMocks, server } from '~shared/api/mocks/server';
import { RecentHistory } from '~shared/helpers/recent-history';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byLabelText, byRole, byText } from '~shared/helpers/testSelector';
import { EntitlementCheckFeatureKey } from '~shared/types/billing';
import { ComponentQualifier } from '~shared/types/component';
import { addons } from '~sq-server-addons/index';
import {
  BillingServiceDefaultDataset,
  BillingServiceMock,
} from '~sq-server-commons/api/mocks/BillingServiceMock';
import BranchesServiceMock from '~sq-server-commons/api/mocks/BranchesServiceMock';
import { MeasuresServiceMock } from '~sq-server-commons/api/mocks/MeasuresServiceMock';
import { PermissionChecksServiceMock } from '~sq-server-commons/api/mocks/PermissionChecksServiceMock';
import SettingsServiceMock from '~sq-server-commons/api/mocks/SettingsServiceMock';
import {
  mockBranch,
  mockMainBranch,
  mockPullRequest,
} from '~sq-server-commons/helpers/mocks/branch-like';
import { mockComponent } from '~sq-server-commons/helpers/mocks/component';
import { mockLoggedInUser } from '~sq-server-commons/helpers/testMocks';
import { AppState } from '~sq-server-commons/types/appstate';
import { EditionKey } from '~sq-server-commons/types/editions';
import { Feature } from '~sq-server-commons/types/features';
import { CurrentUser } from '~sq-server-commons/types/users';
import { ComponentNav } from '../ComponentNav';


jest.mock('~shared/helpers/recent-history', () => ({
  RecentHistory: {
    add: jest.fn(),
    get: jest.fn(),
  },
}));

jest.mock('~shared/components/badges/NewBadge', () => ({
  NewBadge: ({ expirationDate }: { expirationDate: string }) => (
    <span aria-label={`new-badge-${expirationDate}`} />
  ),
}));

const billingHandler = new BillingServiceMock({
  ...BillingServiceDefaultDataset,
  purchasableFeatures: [],
});
const branchesHandler = new BranchesServiceMock();
const measuresHandler = new MeasuresServiceMock();
const settingsHandler = new SettingsServiceMock();
const permissionChecksHandler = new PermissionChecksServiceMock();
const originalScaAddon = addons.sca;
const defaultRecentHistory = [
  { key: 'foo', name: 'Foo', qualifier: ComponentQualifier.Project },
  { key: 'portfoolio', name: 'PortFoolio', qualifier: ComponentQualifier.Portfolio },
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(RecentHistory.get).mockReturnValue(defaultRecentHistory);
  billingHandler.reset();
  branchesHandler.reset();
  measuresHandler.reset();
  settingsHandler.reset();
  permissionChecksHandler.reset();
  addons.sca = originalScaAddon;
  registerServiceMocks(billingHandler, permissionChecksHandler);
});

afterEach(() => {
  resetServiceMocks();
});

function createMockScaAddon(): NonNullable<typeof addons.sca> {
  return {
    PROJECT_LICENSE_ROUTE_NAME: 'project/license_profiles',
    getReleasesUrl: jest.fn().mockReturnValue('/project/dependencies?id=my-project'),
  } as unknown as NonNullable<typeof addons.sca>;
}

const ui = {
  // Header menu
  headerMenu: byRole('menu'),
  headerMenuItemsList: () =>
    byRole('menuitem')
      .getAll()
      .map((n) => n.textContent),

  // Navigation items
  onboardingLink: byText('onboarding.project_analysis.menu_entry'),
  overviewLink: byText('overview.page'),
  summaryLink: byText('summary.page'),
  portfolioDashboardsMenu: byText('portfolio_dashboards.nav'),
  portfolioHealthDashboardLink: byText('portfolio_dashboards.health.page'),
  allDashboardsLink: byText('portfolio_dashboards.all.page'),
  allProjectDashboardsLink: byText('project_dashboards.all.page'),
  issuesLink: byText('issues.page'),
  securityHotspotsLink: byText('layout.security_hotspots'),
  securityReportsLink: byText('layout.security_reports'),
  measuresLink: byText('layout.measures'),
  appCodeLink: byText('view_projects.page'),
  codeLink: byText('code.page'),
  activityLink: byText('project_activity.page'),
  projectInfoLink: byText('project.info.title'),
  applicationInfoLink: byText('application.info.title'),
  projectAgentActivityLink: byText('navigation.project.group.remediation'),
  aiCapabilitiesLink: byText('ai_capabilities.title'),
  qualityProfilesLink: byText('project_quality_profiles.page'),
  qualityGateLink: byText('project_quality_gate.page'),
  qualityGateHistoryLink: byText('layout.quality_gate_history'),
  architectureDiscoveryLink: byText('architecture.page.discovery'),
  architectureModelLink: byText('architecture.page.model.visual.title'),
  architectureDeviationsLink: byText('architecture.page.deviations'),
  navigationItemsList: () => byRole('link', { hidden: true }).getAll().map(getNavigationItemText),

  // Group labels
  analysisGroup: byText('navigation.project.group.analysis'),
  projectGroup: byText('navigation.project.group.project'),
  reportingGroup: byText('navigation.project.group.reporting'),
  policiesGroup: byText('navigation.project.group.policies'),
  architectureGroup: byText('navigation.project.group.architecture'),
  enterpriseArchitectureGroup: byText('navigation.global.enterprise_architecture'),
  administrationGroup: byText('layout.settings.VW'),
};

describe('ComponentNav', () => {
  describe('project navigation', () => {
    it.each([EditionKey.community, EditionKey.developer])(
      'shows Overview but hides Dashboards on %s',
      (edition) => {
        renderComponentNav(
          {
            component: mockComponent({
              analysisDate: '2024-01-01',
              qualifier: ComponentQualifier.Project,
            }),
          },
          [],
          edition,
        );

        expect(ui.overviewLink.get()).toBeInTheDocument();
        expect(ui.allProjectDashboardsLink.query()).not.toBeInTheDocument();
      },
    );

    it.each([EditionKey.enterprise, EditionKey.datacenter])(
      'shows both Overview and Dashboards on %s',
      (edition) => {
        renderComponentNav(
          {
            component: mockComponent({
              analysisDate: '2024-01-01',
              qualifier: ComponentQualifier.Project,
            }),
          },
          [],
          edition,
        );

        expect(ui.overviewLink.get()).toBeInTheDocument();
        expect(ui.allProjectDashboardsLink.get()).toBeInTheDocument();
        expect(
          screen.getByLabelText(`new-badge-${DASHBOARDS_NEW_BADGE_EXPIRATION_DATE}`),
        ).toBeInTheDocument();
      },
    );

    it('should render onboarding link when project is not analyzed', () => {
      const component = mockComponent({
        analysisDate: undefined,
      });

      renderComponentNav({ component });

      expect(ui.navigationItemsList()).toEqual([
        'onboarding.project_analysis.menu_entry',
        'project.info.title',
      ]);
      expect(ui.onboardingLink.get()).toBeInTheDocument();
      expect(ui.summaryLink.query()).not.toBeInTheDocument();
    });

    it('should render analysis menu when project is analyzed', () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
        configuration: {
          showQualityProfiles: true,
          showQualityGates: true,
        },
      });

      renderComponentNav({ component });
      expect(ui.overviewLink.get()).toBeInTheDocument();

      expect(ui.navigationItemsList()).toEqual([
        'overview.page',
        'project_dashboards.all.page',
        'summary.page',
        'issues.page',
        'layout.security_hotspots',
        'layout.measures',
        'project_activity.page',
        'project_quality_profiles.page',
        'project_quality_gate.page',
        'code.page',
        'project.info.title',
      ]);
      expect(ui.onboardingLink.query()).not.toBeInTheDocument();
      expect(ui.summaryLink.get()).toBeInTheDocument();
      expect(getInteractiveElement(ui.analysisGroup.get())).toHaveAttribute(
        'aria-expanded',
        'true',
      );

      const analysisGroup = getNavigationGroupContainer(ui.analysisGroup.get());

      expect(analysisGroup).not.toContainElement(ui.allProjectDashboardsLink.get());
      expect(getInteractiveElement(ui.overviewLink.get())).toHaveAttribute(
        'href',
        '/project/overview?id=my-project',
      );
      expect(ui.issuesLink.get()).toBeInTheDocument();
      expect(ui.securityHotspotsLink.get()).toBeInTheDocument();
      expect(ui.measuresLink.get()).toBeInTheDocument();
      expect(ui.codeLink.get()).toBeInTheDocument();
      expect(ui.activityLink.get()).toBeInTheDocument();
      expect(ui.policiesGroup.get()).toBeInTheDocument();
      expect(ui.qualityProfilesLink.get()).toBeInTheDocument();
      expect(ui.qualityGateLink.get()).toBeInTheDocument();
      expect(ui.projectGroup.get()).toBeInTheDocument();
      expect(ui.projectInfoLink.get()).toBeInTheDocument();
    });

    it('preserves the selected branch in the overview link', () => {
      const component = mockComponent({ analysisDate: '2024-01-01' });
      const useCurrentBranchQuerySpy = jest.spyOn(branchQueries, 'useCurrentBranchQuery');
      useCurrentBranchQuerySpy.mockReturnValue({
        data: mockBranch({ name: 'normal-branch' }),
      } as ReturnType<typeof branchQueries.useCurrentBranchQuery>);

      try {
        renderComponentNav({ component }, [], EditionKey.enterprise, undefined, [
          '/?id=my-project&branch=normal-branch',
        ]);

        expect(getInteractiveElement(ui.overviewLink.get())).toHaveAttribute(
          'href',
          '/project/overview?id=my-project&branch=normal-branch',
        );
      } finally {
        useCurrentBranchQuerySpy.mockRestore();
      }
    });

    it('preserves the selected pull request in the overview link', () => {
      const component = mockComponent({ analysisDate: '2024-01-01' });
      const useCurrentBranchQuerySpy = jest.spyOn(branchQueries, 'useCurrentBranchQuery');
      useCurrentBranchQuerySpy.mockReturnValue({
        data: mockPullRequest({ key: '02' }),
      } as ReturnType<typeof branchQueries.useCurrentBranchQuery>);

      try {
        renderComponentNav({ component }, [], EditionKey.enterprise, undefined, [
          '/?id=my-project&pullRequest=02',
        ]);

        expect(getInteractiveElement(ui.overviewLink.get())).toHaveAttribute(
          'href',
          '/project/overview?id=my-project&pullRequest=02',
        );
      } finally {
        useCurrentBranchQuerySpy.mockRestore();
      }
    });

    it('preserves the selected branch in the dashboards link', () => {
      const component = mockComponent({ analysisDate: '2024-01-01' });
      const useCurrentBranchQuerySpy = jest.spyOn(branchQueries, 'useCurrentBranchQuery');
      useCurrentBranchQuerySpy.mockReturnValue({
        data: mockBranch({ name: 'normal-branch' }),
      } as ReturnType<typeof branchQueries.useCurrentBranchQuery>);

      try {
        renderComponentNav({ component }, [], EditionKey.enterprise, undefined, [
          '/?id=my-project&branch=normal-branch',
        ]);

        expect(getInteractiveElement(ui.allProjectDashboardsLink.get())).toHaveAttribute(
          'href',
          '/project/dashboards?id=my-project&branch=normal-branch',
        );
      } finally {
        useCurrentBranchQuerySpy.mockRestore();
      }
    });

    it('preserves the selected pull request in the dashboards link', () => {
      const component = mockComponent({ analysisDate: '2024-01-01' });
      const useCurrentBranchQuerySpy = jest.spyOn(branchQueries, 'useCurrentBranchQuery');
      useCurrentBranchQuerySpy.mockReturnValue({
        data: mockPullRequest({ key: '02' }),
      } as ReturnType<typeof branchQueries.useCurrentBranchQuery>);

      try {
        renderComponentNav({ component }, [], EditionKey.enterprise, undefined, [
          '/?id=my-project&pullRequest=02',
        ]);

        expect(getInteractiveElement(ui.allProjectDashboardsLink.get())).toHaveAttribute(
          'href',
          '/project/dashboards?id=my-project&pullRequest=02',
        );
      } finally {
        useCurrentBranchQuerySpy.mockRestore();
      }
    });


    it('should render quality gate history link for analyzed projects on the main branch', async () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
      });

      const useCurrentBranchQuerySpy = jest.spyOn(branchQueries, 'useCurrentBranchQuery');
      useCurrentBranchQuerySpy.mockReturnValue({
        data: mockMainBranch({ analysisDate: '2024-01-01' }),
      } as ReturnType<typeof branchQueries.useCurrentBranchQuery>);

      try {
        renderComponentNav({ component });

        expect(await ui.qualityGateHistoryLink.find()).toBeInTheDocument();

        const reportingGroup = getNavigationGroupContainer(ui.reportingGroup.get());

        expect(reportingGroup).toContainElement(ui.qualityGateHistoryLink.get());
      } finally {
        useCurrentBranchQuerySpy.mockRestore();
      }
    });

    it('should not render policies menu when configuration is disabled', () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
        configuration: {
          showQualityProfiles: false,
          showQualityGates: false,
        },
      });

      renderComponentNav({ component });

      expect(ui.navigationItemsList()).toEqual([
        'overview.page',
        'project_dashboards.all.page',
        'summary.page',
        'issues.page',
        'layout.security_hotspots',
        'layout.measures',
        'project_activity.page',
        'code.page',
        'project.info.title',
      ]);
      expect(ui.policiesGroup.query()).not.toBeInTheDocument();
    });

    it('should render administaration menu for admins', () => {

      const component = mockComponent({
        analysisDate: '2024-01-01',
        configuration: {
          showSettings: true,
          showLinks: true,
          showPermissions: true,
          showBackgroundTasks: true,
          showUpdateKey: true,
          extensions: [{ key: 'governance/console', name: 'Governance Console' }],
        },
      });

      renderComponentNav({ component });

      expect(ui.navigationItemsList()).toEqual([
        'overview.page',
        'project_dashboards.all.page',
        'summary.page',
        'issues.page',
        'layout.security_hotspots',
        'layout.measures',
        'project_activity.page',
        'code.page',
        'project.info.title',
        'project_settings.page',
        'project_baseline.page',
        'Governance Console',
        'project_dump.page',
        'project_links.page',
        'permissions.page',
        'background_tasks.page',
        'update_key.page',
        'webhooks.page',
        'deletion.page',
      ]);
    });

  });

  describe('application navigation', () => {
    it('does not render overview or project dashboards for applications', () => {
      const component = mockComponent({
        qualifier: ComponentQualifier.Application,
        analysisDate: '2024-01-01',
        canBrowseAllChildProjects: true,
      });

      renderComponentNav({ component }, [], EditionKey.enterprise);

      expect(ui.overviewLink.query()).not.toBeInTheDocument();
      expect(ui.allProjectDashboardsLink.query()).not.toBeInTheDocument();
      expect(getInteractiveElement(ui.analysisGroup.get())).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    });

    it('should render analysis and information menus for applications', async () => {
      const component = mockComponent({
        qualifier: ComponentQualifier.Application,
        breadcrumbs: [
          {
            key: 'recent-application',
            name: 'Recent application',
            qualifier: ComponentQualifier.Application,
          },
        ],
        analysisDate: '2024-01-01',
        canBrowseAllChildProjects: true,
      });
      jest.mocked(RecentHistory.get).mockReturnValue([
        {
          key: 'recent-application',
          name: 'Recent application',
          qualifier: ComponentQualifier.Application,
        },
      ]);

      const { user } = renderComponentNav({ component });

      expect(ui.navigationItemsList()).toEqual([
        'summary.page',
        'issues.page',
        'layout.security_hotspots',
        'layout.measures',
        'project_activity.page',
        'view_projects.page',
        'application.info.title',
      ]);

      getInteractiveElement(byText('MyProject').get()).focus();
      await user.keyboard('[ArrowDown]');
      expect(getInteractiveElement(byText('Recent application').get())).toHaveAttribute(
        'href',
        '/summary/new_code?id=recent-application',
      );

      // Analysis menu
      expect(ui.summaryLink.get()).toBeInTheDocument();
      expect(getInteractiveElement(ui.summaryLink.get())).toHaveAttribute(
        'href',
        '/summary/new_code?id=my-project',
      );
      expect(ui.issuesLink.get()).toBeInTheDocument();
      expect(ui.securityHotspotsLink.get()).toBeInTheDocument();
      expect(ui.appCodeLink.get()).toBeInTheDocument();

      // Project menu
      expect(ui.projectGroup.get()).toBeInTheDocument();
      expect(ui.applicationInfoLink.get()).toBeInTheDocument();
    });

    it('should hide some menu items when application child projects are inaccessible', () => {
      const component = mockComponent({
        qualifier: ComponentQualifier.Application,
        breadcrumbs: [{ key: 'foo', name: 'Foo', qualifier: ComponentQualifier.Application }],
        analysisDate: '2024-01-01',
        canBrowseAllChildProjects: false,
      });

      renderComponentNav({ component });

      expect(ui.summaryLink.get()).toBeInTheDocument();
      expect(ui.projectGroup.query()).not.toBeInTheDocument();
      expect(ui.policiesGroup.query()).not.toBeInTheDocument();

      expect(ui.navigationItemsList()).toEqual(['summary.page']);
    });

    it('marks Summary active on the overall summary route', () => {
      const component = mockComponent({
        qualifier: ComponentQualifier.Application,
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component }, [], EditionKey.enterprise, undefined, [
        '/summary/overall?id=my-project',
      ]);

      expect(getInteractiveElement(ui.summaryLink.get())).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('portfolio and security reports navigation', () => {
  });

  describe('architecture navigation', () => {
  });

  describe('extensions menu', () => {
    it('should render extensions items', () => {
      const projectComponent = mockComponent({
        analysisDate: '2024-01-01',
        extensions: [{ key: 'custom-extension', name: 'Custom Extension' }],
      });

      renderComponentNav({ component: projectComponent });

      expect(ui.navigationItemsList()).toEqual([
        'overview.page',
        'project_dashboards.all.page',
        'summary.page',
        'issues.page',
        'layout.security_hotspots',
        'Custom Extension',
        'layout.measures',
        'project_activity.page',
        'code.page',
        'project.info.title',
      ]);
      expect(screen.getByText('Custom Extension')).toBeInTheDocument();
    });

    it('should render third-party extension items for portfolios', () => {
      const portfolioComponent = mockComponent({
        qualifier: ComponentQualifier.Portfolio,
        breadcrumbs: [{ key: 'foo', name: 'Foo', qualifier: ComponentQualifier.Portfolio }],
        extensions: [{ key: 'custom-extension', name: 'Custom Extension' }],
      });

      renderComponentNav({ component: portfolioComponent }, [], EditionKey.enterprise);

      expect(getInteractiveElement(byText('Custom Extension').get())).toHaveAttribute(
        'href',
        expect.stringContaining('/project/extension/custom-extension'),
      );
    });
  });

  describe('SCA features', () => {
    it('should render risks link only when SCA feature is enabled', () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component }, [Feature.Sca]);
      expect(byText('dependencies.risks').get()).toBeInTheDocument();
    });

    it('should not render risks link when SCA feature is disabled', () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component }, []);
      expect(byText('dependencies.risks').query()).not.toBeInTheDocument();
    });

    it('should not render dependencies link for analyzed projects when SCA addon is unavailable', () => {
      const component = mockComponent({
        analysisDate: '2024-01-01',
      });

      addons.sca = undefined;

      renderComponentNav({ component }, [Feature.Sca]);
      expect(byText('dependencies.bill_of_materials').query()).not.toBeInTheDocument();
    });

  });

  describe('recent history', () => {
    it('should add projects to recent history but not files', () => {
      const projectComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-project', name: 'MyProject', qualifier: ComponentQualifier.Project },
        ],
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component: projectComponent });
      expect(RecentHistory.add).toHaveBeenCalledWith({
        key: projectComponent.key,
        name: projectComponent.name,
        qualifier: projectComponent.qualifier,
      });
    });

    it('should only show projects and applications in the recently browsed list when viewing a project', async () => {
      jest.mocked(RecentHistory.get).mockReturnValue([
        ...defaultRecentHistory,
        {
          key: 'my-app',
          name: 'MyApp',
          qualifier: ComponentQualifier.Application,
        },
      ]);
      const projectComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-project', name: 'MyProject', qualifier: ComponentQualifier.Project },
        ],
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component: projectComponent });

      fireEvent.keyDown(getInteractiveElement(byText('MyProject').get()), { key: 'ArrowDown' });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('projects.navigation.heading').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MyProject'),
        expect.stringContaining('Foo'),
        expect.stringContaining('MyApp'),
        'navigation.view_all',
      ]);
    });

    it('should show only projects in recent history when applications are not enabled', async () => {
      jest.mocked(RecentHistory.get).mockReturnValue([
        ...defaultRecentHistory,
        {
          key: 'stale-app',
          name: 'Stale application',
          qualifier: ComponentQualifier.Application,
        },
      ]);
      const projectComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-project', name: 'MyProject', qualifier: ComponentQualifier.Project },
        ],
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component: projectComponent }, [], EditionKey.community);

      fireEvent.keyDown(getInteractiveElement(byText('MyProject').get()), { key: 'ArrowDown' });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('qualifiers.TRK').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MyProject'),
        expect.stringContaining('Foo'),
        'navigation.view_all',
      ]);
    });

    it('should only show portfolios in the recently browsed list when viewing a portfolio', async () => {
      jest.mocked(RecentHistory.get).mockReturnValue([
        ...defaultRecentHistory,
        {
          key: 'other-portfolio',
          name: 'OtherPortfolio',
          qualifier: ComponentQualifier.Portfolio,
        },
      ]);
      const portfolioComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-portfolio', name: 'MyPortfolio', qualifier: ComponentQualifier.Portfolio },
        ],
        key: 'my-portfolio',
        name: 'MyPortfolio',
        qualifier: ComponentQualifier.Portfolio,
      });

      renderComponentNav({ component: portfolioComponent });

      fireEvent.keyDown(getInteractiveElement(byText('MyPortfolio').get()), { key: 'ArrowDown' });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('qualifiers.VW').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MyPortfolio'),
        expect.stringContaining('PortFoolio'),
        expect.stringContaining('OtherPortfolio'),
        'navigation.view_all',
      ]);
      expect(getInteractiveElement(byText('navigation.view_all').get())).toHaveAttribute(
        'href',
        '/portfolios',
      );
    });

    it('should update recent history when switching from a project to a sub-portfolio', async () => {
      jest.mocked(RecentHistory.get).mockReturnValue([
        ...defaultRecentHistory,
        {
          key: 'peer-sub-portfolio',
          name: 'PeerSubPortfolio',
          qualifier: ComponentQualifier.SubPortfolio,
        },
        {
          key: 'my-app',
          name: 'MyApp',
          qualifier: ComponentQualifier.Application,
        },
      ]);
      const projectComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-project', name: 'MyProject', qualifier: ComponentQualifier.Project },
        ],
        analysisDate: '2024-01-01',
      });
      const subPortfolioComponent = mockComponent({
        breadcrumbs: [
          {
            key: 'my-sub-portfolio',
            name: 'MySubPortfolio',
            qualifier: ComponentQualifier.SubPortfolio,
          },
        ],
        key: 'my-sub-portfolio',
        name: 'MySubPortfolio',
        qualifier: ComponentQualifier.SubPortfolio,
      });

      const { rerender, user } = renderComponentNav({ component: projectComponent });

      fireEvent.keyDown(getInteractiveElement(byText('MyProject').get()), { key: 'ArrowDown' });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('projects.navigation.heading').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MyProject'),
        expect.stringContaining('Foo'),
        expect.stringContaining('MyApp'),
        'navigation.view_all',
      ]);

      await user.keyboard('{Escape}');
      expect(ui.headerMenu.query()).not.toBeInTheDocument();

      measuresHandler.setComponents({
        component: subPortfolioComponent,
        ancestors: [],
        children: [],
      });
      rerender(<ComponentNav component={subPortfolioComponent} />);

      fireEvent.keyDown(getInteractiveElement(byText('MySubPortfolio').get()), {
        key: 'ArrowDown',
      });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('qualifiers.SVW').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MySubPortfolio'),
        expect.stringContaining('PortFoolio'),
        expect.stringContaining('PeerSubPortfolio'),
        'navigation.view_all',
      ]);
      expect(getInteractiveElement(byText('navigation.view_all').get())).toHaveAttribute(
        'href',
        '/portfolios',
      );
    });

    it('should only show projects and applications in the recently browsed list when viewing an application', async () => {
      jest.mocked(RecentHistory.get).mockReturnValue([
        ...defaultRecentHistory,
        {
          key: 'other-application',
          name: 'OtherApplication',
          qualifier: ComponentQualifier.Application,
        },
      ]);
      const applicationComponent = mockComponent({
        breadcrumbs: [
          {
            key: 'my-application',
            name: 'MyApplication',
            qualifier: ComponentQualifier.Application,
          },
        ],
        key: 'my-application',
        name: 'MyApplication',
        qualifier: ComponentQualifier.Application,
      });

      renderComponentNav({ component: applicationComponent });

      fireEvent.keyDown(getInteractiveElement(byText('MyApplication').get()), {
        key: 'ArrowDown',
      });

      expect(await ui.headerMenu.find()).toBeInTheDocument();
      expect(ui.headerMenu.byText('projects.navigation.heading').get()).toBeInTheDocument();
      expect(ui.headerMenuItemsList()).toEqual([
        expect.stringContaining('MyApplication'),
        expect.stringContaining('Foo'),
        expect.stringContaining('OtherApplication'),
        'navigation.view_all',
      ]);
    });

    it('should render a non-interactive header without a dropdown when there is no recent history to show', () => {
      jest.mocked(RecentHistory.get).mockReturnValue([]);
      const projectComponent = mockComponent({
        breadcrumbs: [
          { key: 'my-project', name: 'MyProject', qualifier: ComponentQualifier.Project },
        ],
        analysisDate: '2024-01-01',
      });

      renderComponentNav({ component: projectComponent });

      expect(byText('MyProject').get()).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /MyProject/ })).not.toBeInTheDocument();
      expect(ui.headerMenu.query()).not.toBeInTheDocument();
    });
  });
});

function renderComponentNav(
  props: ComponentProps<typeof ComponentNav>,
  features: Feature[] = [],
  edition = EditionKey.enterprise,
  initialCurrentUser?: CurrentUser,
  initialEntries: string[] = ['/'],
) {
  const { component, isInProgress = false, isPending = false } = props;

  measuresHandler.setComponents({ component, ancestors: [], children: [] });

  const nav = (
    <ComponentNav component={component} isInProgress={isInProgress} isPending={isPending} />
  );

  return renderWithRouter(nav, {
    additionalRoutes: <Route element={nav} path="/summary/overall" />,
    availableFeatures: features,
    appState: {
      edition,
      qualifiers: [
        ...(edition === EditionKey.enterprise ? [ComponentQualifier.Portfolio] : []),
        ...(edition !== EditionKey.community ? [ComponentQualifier.Application] : []),
      ],
    } as AppState,
    initialCurrentUser,
    initialEntries,
  });
}

function getNavigationItemText(element: HTMLElement) {
  // Ignore the aria-hidden icon and keep only the visible label text
  return Array.from(element.children)
    .filter((child) => child.getAttribute('aria-hidden') !== 'true')
    .map((child) => child.textContent ?? '')
    .join('');
}

/* eslint-disable testing-library/no-node-access -- The standalone sidebar is aria-hidden. */
function getInteractiveElement(element: HTMLElement): HTMLAnchorElement | HTMLButtonElement {
  // The standalone sidebar is aria-hidden, so role queries cannot reach its interactive parent.
  const interactiveElement = element.closest<HTMLAnchorElement | HTMLButtonElement>('a, button');

  if (interactiveElement === null) {
    throw new Error('Expected navigation label to have an interactive parent');
  }

  return interactiveElement;
}

function getNavigationGroupContainer(element: HTMLElement) {
  const navigationGroupContainer = element.closest('li');

  if (navigationGroupContainer === null) {
    throw new Error('Expected navigation group label to be rendered inside a list item');
  }

  return navigationGroupContainer;
}
/* eslint-enable testing-library/no-node-access */
