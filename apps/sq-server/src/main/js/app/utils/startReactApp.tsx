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

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { EchoesProvider } from '@sonarsource/echoes-react';
import '@sonarsource/echoes-react/styles/sonar.css';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Agentation } from 'agentation';
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { IntlShape, RawIntlProvider } from 'react-intl';
import { Outlet, Route, createBrowserRouter, createRoutesFromElements } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { qualityGateHistoryRoutes } from '~feature-quality-gate-history/components/routes';
import { A11yProvider } from '~shared/components/a11y/A11yProvider';
import { A11ySkipLinks } from '~shared/components/a11y/A11ySkipLinks';
import { EchoesBrandSwitcher } from '~shared/components/EchoesBrandSwitcher';
import NotFound from '~shared/components/NotFound';
import { ResetLayerStack } from '~shared/components/ResetLayerStack';
import StateCallbackHandler from '~shared/components/StateCallbackHandler';
import { subscribeApiOverridesInvalidation } from '~shared/helpers/api-overrides';
import { echoesRouter } from '~shared/helpers/echoes-router';
import { lazyLoadComponent } from '~shared/helpers/lazyLoadComponent';
import { ThemeController } from '~shared/helpers/ThemeController';
import { useFeatureCommunicationLimiter } from '~shared/hooks/feature-communication/useFeatureCommunicationLimiter';
import { ComponentQualifier } from '~shared/types/component';
import { addons } from '~sq-server-addons/index';
import SuggestionsProvider from '~sq-server-commons/components/embed-docs-modal/SuggestionsProvider';
import { AddonsContext } from '~sq-server-commons/context/addons/AddonsContext';
import { DEFAULT_APP_STATE } from '~sq-server-commons/context/app-state/AppStateContext';
import AppStateContextProvider from '~sq-server-commons/context/app-state/AppStateContextProvider';
import {
  AvailableFeaturesContext,
  DEFAULT_AVAILABLE_FEATURES,
} from '~sq-server-commons/context/available-features/AvailableFeaturesContext';
import CurrentUserContextProvider from '~sq-server-commons/context/current-user/CurrentUserContextProvider';
import IndexationContextProvider from '~sq-server-commons/context/indexation/IndexationContextProvider';

import { getBaseUrl } from '~sq-server-commons/helpers/system';
import { queryClient } from '~sq-server-commons/queries/queryClient';
import { AppState } from '~sq-server-commons/types/appstate';
import { EditionKey } from '~sq-server-commons/types/editions';
import { Feature } from '~sq-server-commons/types/features';
import { CurrentUser } from '~sq-server-commons/types/users';
import accountRoutes from '../../apps/account/routes';
import auditLogsRoutes from '../../apps/audit-logs/routes';
import backgroundTasksRoutes from '../../apps/background-tasks/routes';
import codeRoutes from '../../apps/code/routes';
import codingRulesRoutes from '../../apps/coding-rules/routes';
import componentMeasuresRoutes from '../../apps/component-measures/routes';
import groupsRoutes from '../../apps/groups/routes';
import { globalIssuesRoutes, projectIssuesRoutes } from '../../apps/issues/routes';
import maintenanceRoutes from '../../apps/maintenance/routes';
import marketplaceRoutes from '../../apps/marketplace/routes';
import SlackOAuthCallback from '../../apps/oauth/SlackOAuthCallback';
import overviewRoutes from '../../apps/overview/routes';
import permissionTemplatesRoutes from '../../apps/permission-templates/routes';
import { globalPermissionsRoutes, projectPermissionsRoutes } from '../../apps/permissions/routes';
import projectActivityRoutes from '../../apps/projectActivity/routes';
import { componentRoutes as projectDashboardRoutes } from '../../apps/projectDashboards/routes';
import projectDeletionRoutes from '../../apps/projectDeletion/routes';
import projectDumpRoutes from '../../apps/projectDump/routes';
import projectInfoRoutes from '../../apps/projectInformation/routes';
import projectKeyRoutes from '../../apps/projectKey/routes';
import projectLinksRoutes from '../../apps/projectLinks/routes';
import projectNewCodeDefinitionRoutes from '../../apps/projectNewCode/routes';
import projectQualityGateRoutes from '../../apps/projectQualityGate/routes';
import projectQualityProfilesRoutes from '../../apps/projectQualityProfiles/routes';
import projectsRoutes from '../../apps/projects/routes';
import projectsManagementRoutes from '../../apps/projectsManagement/routes';
import qualityGatesRoutes from '../../apps/quality-gates/routes';
import qualityProfilesRoutes from '../../apps/quality-profiles/routes';
import securityHotspotsRoutes from '../../apps/security-hotspots/routes';
import sessionsRoutes from '../../apps/sessions/routes';
import settingsRoutes from '../../apps/settings/routes';
import systemRoutes from '../../apps/system/routes';
import tutorialsRoutes from '../../apps/tutorials/routes';
import usersRoutes from '../../apps/users/routes';
import webAPIRoutesV2 from '../../apps/web-api-v2/routes';
import webAPIRoutes from '../../apps/web-api/routes';
import webhooksRoutes from '../../apps/webhooks/routes';
import { AccountContainer } from '../components/AccountContainer';
import AdminContainer from '../components/AdminContainer';
import App from '../components/App';
import ComponentContainer from '../components/ComponentContainer';
import DocumentationRedirect from '../components/DocumentationRedirect';
import {
  globalAdminExtensionMigratedRoutes,
  projectAdminExtensionMigratedRoutes,
} from '../components/extensions/Extension';
import GlobalAdminPageExtension from '../components/extensions/GlobalAdminPageExtension';
import GlobalPageExtension from '../components/extensions/GlobalPageExtension';
import ProjectAdminPageExtension from '../components/extensions/ProjectAdminPageExtension';
import ProjectPageExtension from '../components/extensions/ProjectPageExtension';
import GlobalContainer from '../components/GlobalContainer';
import GlobalPageExtensionContainer from '../components/GlobalPageExtensionContainer';
import Landing from '../components/Landing';
import MigrationContainer from '../components/MigrationContainer';
import NonAdminPagesContainer from '../components/NonAdminPagesContainer';
import { PoliciesContainer } from '../components/PoliciesContainer';
import ProjectAdminContainer from '../components/ProjectAdminContainer';
import { SimpleContainer } from '../components/SimpleContainer';
import { GlobalStyles } from '../styles/GlobalStyles';
import exportModulesAsGlobals from './exportModulesAsGlobals';

function renderComponentRoutes({
  hasAicaFeature,
  hasApplicationFeature,
  hasApplicationReportFeature,
  hasArchitectureCoreFeature,
  hasArchitectureEnterpriseFeature,
  hasBranchSupport,
  hasCbomFeature,
  hasPortfolioFeature,
  hasScaFeature,
  hasSecurityReportsFeature,
}: {
  hasAicaFeature: boolean;
  hasApplicationFeature: boolean;
  hasApplicationReportFeature: boolean;
  hasArchitectureCoreFeature: boolean;
  hasArchitectureEnterpriseFeature: boolean;
  hasBranchSupport: boolean;
  hasCbomFeature: boolean;
  hasPortfolioFeature: boolean;
  hasScaFeature: boolean;
  hasSecurityReportsFeature: boolean;
}) {
  return (
    <Route element={<ComponentContainer />}>
      {/* This container is a catch-all for all non-admin pages */}
      <Route element={<NonAdminPagesContainer />}>
        {codeRoutes()}
        {componentMeasuresRoutes()}
        {overviewRoutes()}
        {hasPortfolioFeature && addons.portfolios?.componentRoutes()}
        {projectDashboardRoutes()}
        {hasSecurityReportsFeature && addons.securityReports?.componentRoutes()}

        {projectActivityRoutes()}
        <Route
          element={<ProjectPageExtension />}
          path="project/extension/:pluginKey/:extensionKey"
        />
        {hasArchitectureCoreFeature && (
          <Route path="project">
            {addons.architecture?.coreRoutes()}
            {hasArchitectureEnterpriseFeature && addons.architecture?.enterpriseRoutes?.()}
          </Route>
        )}
        {hasCbomFeature && addons.cbom && (
          <Route element={<addons.cbom.CbomAuthGuard />}>
            <Route path="project">{addons.cbom.projectRoutes}</Route>
            {hasPortfolioFeature && (
              <Route element={<addons.cbom.PortfolioCbomContainer />} path="portfolio">
                {addons.cbom.portfolioRoutes}
              </Route>
            )}
          </Route>
        )}
        {projectIssuesRoutes()}
        {addons.remediationAgent?.remediationAgentProjectRoutes()}
        {addons.remediationAgent?.hunterAgentProjectRoutes?.()}
        {hasScaFeature && addons?.sca?.projectRoutes}
        {securityHotspotsRoutes()}
        {qualityGateHistoryRoutes()}
        {projectQualityGateRoutes()}
        {projectQualityProfilesRoutes()}
        {projectInfoRoutes()}

        {tutorialsRoutes()}
      </Route>

      <Route path="project">
        {/* Pages migrated to the new layout get their <main> from Layout.PageContent */}
        <Route element={<ProjectAdminContainer skipMainWrapper />}>
          {/* Extensions moved to the monorepo */}
          {hasApplicationFeature && addons.applications?.componentRoutes()}
          {hasApplicationReportFeature && addons.applicationReport?.componentRoutes()}
          {hasPortfolioFeature && addons.portfolios?.componentAdminRoutes()}

          {/* Migrated internal Sonar project admin extensions */}
          {projectAdminExtensionMigratedRoutes()}

          {/* 3rd-party project admin extensions (both legacy and modern) */}
          <Route
            element={<ProjectAdminPageExtension />}
            path="admin/extension/:pluginKey/:extensionKey"
          />

          {hasBranchSupport && addons.branches?.routes()}
          {hasAicaFeature && addons.aica?.aicaSettingsRoutes()}
          {addons.remediationAgent?.projectSettingsRoutes()}

          {backgroundTasksRoutes()}
          {projectDeletionRoutes()}
          {projectDumpRoutes()}
          {projectKeyRoutes()}
          {projectLinksRoutes()}
          {projectNewCodeDefinitionRoutes()}
          {settingsRoutes()}
          {webhooksRoutes()}
        </Route>
      </Route>
      <Route element={<ProjectAdminContainer skipMainWrapper />}>
        {projectPermissionsRoutes()}
      </Route>
    </Route>
  );
}

function renderAdminRoutes({
  hasPortfolioFeature,
  hasArchitectureFeature,
}: {
  hasPortfolioFeature: boolean;
  hasArchitectureFeature: boolean;
}) {
  return (
    <Route path="admin">
      <Route element={<AdminContainer />}>
        {hasPortfolioFeature && addons.portfolios?.globalAdminRoutes()}
        {addons.remediationAgent?.globalAdminRoutes()}
        {hasArchitectureFeature && addons.architecture?.globalAdminRoutes?.()}

        {/* Migrated internal Sonar admin extensions */}
        {globalAdminExtensionMigratedRoutes()}

        {/* 3rd-party global admin extensions (both legacy and modern) */}
        <Route element={<GlobalAdminPageExtension />} path="extension/:pluginKey/:extensionKey" />

        {/* Other admin pages */}
        {auditLogsRoutes()}
        {backgroundTasksRoutes()}
        {globalPermissionsRoutes()}
        {groupsRoutes()}
        {addons.license?.routes()}
        {marketplaceRoutes()}
        <Route element={<OnboardingDashboardPage />} path="project-coverage" />
        {permissionTemplatesRoutes()}
        {projectsManagementRoutes()}
        {settingsRoutes()}
        {systemRoutes()}
        {usersRoutes()}
        {webhooksRoutes()}
      </Route>
    </Route>
  );
}

function renderRedirects() {
  return (
    <>
      {/*
       * This redirect enables analyzers and PDFs to link to the correct version of the
       * documentation without having to compute the direct links themselves (DRYer).
       */}
      <Route element={<DocumentationRedirect />} path="/documentation/*" />
    </>
  );
}

const FormattingHelp = lazyLoadComponent(() => import('../components/FormattingHelp'));
const ExternalProductConnection = lazyLoadComponent(
  () => import('../components/external-product-connection/ExternalProductConnection'),
);
const ResetPassword = lazyLoadComponent(() => import('../components/ResetPassword'));
const ChangeAdminPasswordApp = lazyLoadComponent(
  () => import('../../apps/change-admin-password/ChangeAdminPasswordApp'),
);
const PluginRiskConsent = lazyLoadComponent(() => import('../components/PluginRiskConsent'));
const OnboardingDashboardPage = lazyLoadComponent(() =>
  import('../../apps/onboarding-dashboard/OnboardingDashboardPage').then((m) => ({
    default: m.OnboardingDashboardPage,
  })),
);

function RootWrapper() {
  useFeatureCommunicationLimiter();

  return (
    <EchoesProvider router={echoesRouter}>
      <EchoesBrandSwitcher />
      <ResetLayerStack>
        <SuggestionsProvider>
          <A11yProvider>
            <A11ySkipLinks />
            <IndexationContextProvider>
              <Outlet />
            </IndexationContextProvider>
          </A11yProvider>
        </SuggestionsProvider>
      </ResetLayerStack>
    </EchoesProvider>
  );
}

const router = ({
  availableFeatures,
  governanceInstalled,
  hasApplicationFeature,
  isEnterprise,
}: {
  availableFeatures: Feature[];
  governanceInstalled: boolean;
  hasApplicationFeature: boolean;
  isEnterprise: boolean;
}) => {
  const hasArchitectureCoreFeature = availableFeatures.includes(Feature.Architecture);
  const hasArchitectureEnterpriseFeature = isEnterprise;

  return createBrowserRouter(
    createRoutesFromElements(
      // Wrapper to set containers and providers that need access to the router context for all routes.
      // This way we can use router context in toast message, for example render links
      <Route element={<RootWrapper />}>
        {renderRedirects()}

        <Route element={<FormattingHelp />} path="formatting/help" />

        <Route element={<SimpleContainer />}>{maintenanceRoutes()}</Route>

        <Route element={<AccountContainer />}>
          {/* External product (IDE/CLI) user token generation */}
          <Route element={<ExternalProductConnection />} path="auth" />
          {/* Backward compatibility: for older SonarQube IDEs */}
          <Route element={<ExternalProductConnection />} path="sonarlint/auth" />
        </Route>

        <Route element={<MigrationContainer />}>
          {sessionsRoutes()}

          {addons.mcpOAuth?.routes}

          <Route element={<App />} path="/">
            <Route element={<Landing />} index />

            <Route element={<GlobalContainer />}>
              {accountRoutes()}

              <Route element={<PoliciesContainer />}>
                {codingRulesRoutes()}
                {qualityGatesRoutes()}
                {qualityProfilesRoutes()}
                {availableFeatures.includes(Feature.Sca) && addons.sca?.licenseRoutes}
              </Route>

              <Route element={<GlobalPageExtensionContainer />}>
                <Route
                  element={<GlobalPageExtension />}
                  path="extension/:pluginKey/:extensionKey"
                />
              </Route>

              {globalIssuesRoutes()}

              {addons.securityAlerts?.globalRoutes}

              {projectsRoutes()}

              {webAPIRoutes()}
              {webAPIRoutesV2()}

              {renderComponentRoutes({
                hasArchitectureCoreFeature,
                hasArchitectureEnterpriseFeature,
                hasBranchSupport: availableFeatures.includes(Feature.BranchSupport),
                hasCbomFeature: availableFeatures.includes(Feature.Cbom),
                hasScaFeature: availableFeatures.includes(Feature.Sca),
                hasAicaFeature: availableFeatures.includes(Feature.AiCodeAssurance),
                hasPortfolioFeature: governanceInstalled,
                hasApplicationFeature,
                hasApplicationReportFeature: governanceInstalled,
                hasSecurityReportsFeature: isEnterprise,
              })}

              {governanceInstalled && addons.portfolios?.globalRoutes()}
              {addons.vortexDashboard?.globalRoutes()}
              {hasArchitectureCoreFeature &&
                hasArchitectureEnterpriseFeature &&
                addons.architecture?.globalRoutes?.()}

              {renderAdminRoutes({
                hasPortfolioFeature: governanceInstalled,
                hasArchitectureFeature: hasArchitectureCoreFeature,
              })}

              <Route element={<StateCallbackHandler />} path="callback" />
            </Route>

            <Route element={<SimpleContainer hideTopBarAndFooter />}>
              <Route
                // We don't want this route to have any menu.
                // That is why we can not have it under the accountRoutes
                element={<ResetPassword />}
                path="account/reset_password"
              />

              <Route
                // We don't want this route to have any menu. This is why we define it here
                // rather than under the admin routes.
                element={<ChangeAdminPasswordApp />}
                path="admin/change_admin_password"
              />

              <Route
                // We don't want this route to have any menu. This is why we define it here
                // rather than under the admin routes.
                element={<PluginRiskConsent />}
                path="admin/plugin_risk_consent"
              />
            </Route>

            <Route element={<SimpleContainer />}>
              <Route element={<NotFound />} path="not_found" />
              <Route element={<NotFound />} path="*" />

              <Route path="oauth-callback">
                <Route element={<SlackOAuthCallback />} path="slack" />
              </Route>
            </Route>
          </Route>
        </Route>
      </Route>,
    ),
    { basename: getBaseUrl() },
  );
};

export default function startReactApp(
  l10nBundle: IntlShape,
  currentUser?: CurrentUser,
  appState?: AppState,
  availableFeatures: Feature[] = DEFAULT_AVAILABLE_FEATURES,
) {
  exportModulesAsGlobals();

  const el = document.getElementById('content');
  const root = createRoot(el as HTMLElement);
  const governanceInstalled = Boolean(appState?.qualifiers.includes(ComponentQualifier.Portfolio));
  const hasApplicationFeature = Boolean(
    appState?.qualifiers.includes(ComponentQualifier.Application),
  );

  const isEnterprise =
    appState?.edition === EditionKey.enterprise || appState?.edition === EditionKey.datacenter;

  root.render(
    <>
      <HelmetProvider>
        <AppStateContextProvider appState={appState ?? DEFAULT_APP_STATE}>
          <AvailableFeaturesContext.Provider value={availableFeatures}>
            <AddonsContext.Provider value={addons}>
              <CurrentUserContextProvider currentUser={currentUser}>
                <RawIntlProvider value={l10nBundle}>
                  <QueryClientProvider client={queryClient}>
                    <ThemeController>
                      {/* GlobalStyles needs to be a child of ThemeController,
                      to ensure it watches the theme properly */}
                      <GlobalStyles />
                    </ThemeController>
                    <Helmet
                      titleTemplate={getIntl().formatMessage({ id: 'page_title.template.default' })}
                    />

                    <RouterProvider
                      router={router({
                        availableFeatures,
                        governanceInstalled,
                        hasApplicationFeature,
                        isEnterprise,
                      })}
                    />

                    <ReactQueryDevtools initialIsOpen={false} />
                    {process.env.NODE_ENV === 'development' && <ApiOverridesQueryInvalidator />}
                  </QueryClientProvider>
                </RawIntlProvider>
              </CurrentUserContextProvider>
            </AddonsContext.Provider>
          </AvailableFeaturesContext.Provider>
        </AppStateContextProvider>
      </HelmetProvider>
      {process.env.NODE_ENV === 'development' && (
        <Agentation
          endpoint={process.env.AGENTATION_ENDPOINT ?? 'http://localhost:4747'}
          onSessionCreated={(sessionId: string) => {
            // eslint-disable-next-line no-console
            console.log('Agentation session started:', sessionId);
          }}
        />
      )}
    </>,
  );
}

function ApiOverridesQueryInvalidator() {
  const client = useQueryClient();

  useEffect(() => subscribeApiOverridesInvalidation(client), [client]);

  return null;
}
