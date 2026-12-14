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

import { AgentCentricDocLink, type DocLink } from '../../helpers/doc-links';
import { useDocUrl, useUncataloguedDocUrl } from '../../helpers/docs';

export { AgentCentricDocLink };

export const userTokenUrl = '/account/security';

/**
 * SharedDocLink entries are consistent across cloud and server.
 * Though they may not necessarily have the same URL,
 * they deal with the same subject matter */
export enum SharedDocLink {
  AnalyzingDependencies = '/advanced-security/analyzing-projects-for-dependencies/',
  ArchitectureModel = '/design-and-architecture/configuring-the-architecture-analysis/',
  ArchitectureModelDeclaration = '/design-and-architecture/configuring-the-architecture-analysis/#declaration',
  CbomSupportedLanguages = '/advanced-security/cryptographic-posture#supported-languages-and-libraries',
  CIAnalysisSetup = '/analyzing-source-code/ci-integration/overview/',
  CIAnalysisTokenGitHub = '/analyzing-source-code/ci-integration/github-actions/#storing-the-authentication-token-in-github-for-your-project',
  CIAnalysisTokenGitLab = '/analyzing-source-code/ci-integration/gitlab-ci-cd/#configuring-analysis-parameters',
  CIConfigurationForManyProjects = '/quickstart-guide/project-coverage/#configure-ci-for-many-projects',
  CIConfigurationTroubleshooting = '/quickstart-guide/project-coverage/#troubleshooting-the-analysis',
  ContainerScanning = '/advanced-security/container-scanning/',
  // TODO Replace this temporary link when the portfolio dashboard metrics documentation is confirmed.
  PortfolioDashboardMetrics = '/user-guide/code-metrics/metrics-definition/#portfolio-dashboard-metrics',
  ProjectDashboardMetrics = '/user-guide/code-metrics/metrics-definition/',
  DependencyRisks = '/advanced-security/reviewing-and-fixing-dependency-risks/',
  DependencyRisksReachability = '/advanced-security/reviewing-and-fixing-dependency-risks/#vulnerability-reachability',
  JiraIntegration = '/instance-administration/integrations/jira-cloud',
  JiraIntegrationProjectBinding = '/project-administration/integrations/jira-cloud',
  JiraIntegrationTroubleshooting = '/instance-administration/integrations/jira-cloud#troubleshooting',
  LicenseProfiles = '/advanced-security/managing-license-profiles-and-policies/',
  NewCodeDefinition = '/user-guide/about-new-code#new-code-definitions',
  QualityGates = '/quality-standards-administration/managing-quality-gates/introduction-to-quality-gates/',
  SCATroubleshooting = '/advanced-security/troubleshooting/',
  SecurityAlerts = '/user-guide/security-alerts',
  SecurityHotspotsDeprecation = '/server-update-and-maintenance/release-notes#deprecations-and-removals',
  SlackIntegration = '/instance-administration/integrations/slack',
  SlackSubscriptionSetup = '/user-guide/managing-your-account/subscribing-to-notifications/slack',
  FailedPipelineGate = '/analyzing-source-code/ci-integration/not-integrated-tools',
}

/**
 * Returns a URL for a shared documentation link.
 * Only use this for SharedDocLink entries.
 * For other documentation links, use `useDocUrl` instead.
 */
export function useSharedDocUrl(to: SharedDocLink | DocLink): string;
export function useSharedDocUrl(): (to: SharedDocLink | DocLink) => string;
export function useSharedDocUrl(to?: SharedDocLink | DocLink) {
  return useUncataloguedDocUrl(to);
}

/**
 * Resolves a link from the agent-centric-development-cycle docs site (Vortex, Hunter Agent, …),
 * as opposed to `useSharedDocUrl`'s generic SonarQube docs site. Server's `useDocUrl` already
 * routes `AgentCentricDocLink` values to the right base URL; this just narrows it to that enum so
 * `feature-vortex-dashboard` doesn't need to reach past `~adapters` for it.
 */
export function useAgentCentricDocUrl(to: AgentCentricDocLink): string;
export function useAgentCentricDocUrl(): (to: AgentCentricDocLink) => string;
export function useAgentCentricDocUrl(to?: AgentCentricDocLink) {
  const getDocUrl = useDocUrl();
  return to === undefined ? getDocUrl : getDocUrl(to);
}
