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

import { AlmKeys } from '../types/alm-settings';

export const COMMUNITY_FORUM_URL = 'https://community.sonarsource.com/c/help/sq';
export const WEB_API_DOCS_URL = 'https://api-docs.sonarsource.com/';

export const DOC_URL = 'https://docs.sonarsource.com/sonarqube-server';

export const AGENT_CENTRIC_DOC_BASE_URL =
  'https://docs.sonarsource.com/agent-centric-development-cycle';

export enum AgentCentricDocLink {
  AgenticAnalysis = '/verify/sonar-vortex-agentic-analysis',
  ContextAugmentation = '/guide/sonar-vortex-context-augmentation',
  HunterAgent = '/verify/hunter-agent',
  HunterAgentDetectedVulnerabilities = '/in-your-long-living-branches-the-code-maintenance-loop/hunter-agent#what-it-detects',
  RemediationAgent = '/solve/remediation-agent#sca-basic-remediation',
  Vortex = '/inside-your-agent-the-agentic-loop/sonar-vortex',
  VortexInstallGuide = '/inside-your-agent-the-agentic-loop/how-to-guides',
}

export enum DocLink {
  AccountTokens = '/user-guide/managing-tokens/',
  ActiveVersions = '/server-update-and-maintenance/update/release-cycle-model',
  AdvancedSecurity = '/advanced-security/introduction/',
  AiAgentsDeploy = '/server-installation/ai-agents',
  AiCodeAssurance = '/ai-capabilities/',
  AiCodeAssuranceProfiles = '/quality-standards-administration/ai-code-assurance/quality-profiles-for-agentic-ai',
  AiCodeFixEnabling = '/instance-administration/ai-features/enable-ai-codefix/',
  AiCodeAssuranceQualifyQualityGate = '/ai-capabilities/ai-code-assurance/',
  AlmAzureIntegration = '/discovering/devops-platforms/azure-devops',
  AlmBitBucketCloudAuth = '/instance-administration/authentication/bitbucket-cloud/',
  AlmBitBucketCloudIntegration = '/discovering/devops-platforms/bitbucket-cloud',
  AlmBitBucketCloudIntegrationApiToken = '/project-administration/creating-project/bitbucket-cloud/import-repos#step-1-create-an-api-token',
  AlmBitBucketCloudSettings = '/instance-administration/authentication/bitbucket-cloud/#setting-your-authentication-settings-in-sonarqube',
  AlmBitBucketDataCenterIntegration = '/instance-administration/devops-platforms/bitbucket-data-center/',
  AlmGitHubAuth = '/instance-administration/authentication/github/',
  AlmGitHubIntegration = '/discovering/devops-platforms/github',
  AlmGitHubMonorepoWorkfileExample = '/analyzing-source-code/ci-integration/github-actions#configure-build-yml',
  AlmGitLabAuth = '/instance-administration/authentication/gitlab/setting-up/',
  AlmGitLabAuthJITProvisioningMethod = '/instance-administration/authentication/gitlab/provisioning-modes/just-in-time/',
  AlmGitLabAuthAutoProvisioningMethod = '/instance-administration/authentication/gitlab/provisioning-modes/automatic/',
  AlmGitLabIntegration = '/discovering/devops-platforms/gitlab',
  AlmSamlAuth = '/instance-administration/authentication/saml/overview/',
  AlmSamlScimAuth = '/instance-administration/authentication/saml/scim/overview/',
  AnalysisScope = '/project-administration/adjusting-analysis/setting-analysis-scope/introduction',
  AnalysisScopeWildcardPatterns = '/project-administration/adjusting-analysis/setting-analysis-scope/defining-matching-patterns/',
  AuthOverview = '/instance-administration/authentication/overview/',
  BackgroundTasks = '/analyzing-source-code/background-tasks/',
  BackgroundTasksReIndexingSingleProject = '/server-update-and-maintenance/maintenance/reindexing#reindexing-single-project',
  BacklogFixSuggestions = '/user-guide/issues/with-ai-features/backlog-fix-suggestions',
  BranchAnalysis = '/discovering/code-analysis/branch-analysis',
  CFamilyBuildWrapper = '/analyzing-source-code/languages/c-family/prerequisites/#using-buildwrapper',
  CFamilyCompilationDatabase = '/analyzing-source-code/languages/c-family/prerequisites/#using-thirdparty-tools',
  CIAnalysisSetup = '/analyzing-source-code/ci-integration',
  CIJenkins = '/analyzing-source-code/ci-integration/jenkins-integration/key-features/',
  CleanCode = '/quality-standards-administration/managing-rules/software-qualities',
  CleanCodeDefinition = '/glossary/',
  CLIImportRepositories = '/sonarqube-cli/administration/importing-repositories',
  DatabaseRequirements = '/server-installation/installing-the-database/#database-requirements',
  DeprecatedFeatures = '/server-update-and-maintenance/release-notes#deprecations-and-removals',
  InactiveBranches = '/project-administration/maintaining-project/maintaining-the-branches-of-your-project#manage-inactive-branches',
  InstanceAdminEncryption = '/instance-administration/security/encrypting-settings',
  InstanceAdminLicense = '/instance-administration/license-administration/',
  InstanceAdminLicenseOnlineActivation = '/instance-administration/license-administration/online-license-management#online-activation',
  InstanceAdminLoC = '/server-update-and-maintenance/monitoring/lines-of-code',
  InstanceAdminMarketplace = '/server-update-and-maintenance/update/marketplace',
  InstanceAdminPluginVersionMatrix = '/server-installation/plugins/plugin-version-matrix/',
  InstanceAdminQualityProfiles = '/quality-standards-administration/managing-quality-profiles/introduction/',
  InstanceAdminQualityProfilesPrioritizingRules = '/quality-standards-administration/managing-quality-profiles/editing-a-custom-quality-profile/#marking-a-rule-as-prioritized',
  InstanceAdminReindexation = '/server-update-and-maintenance/maintenance/reindexing',
  InstanceAdminSecurity = '/instance-administration/system-functions/security/',
  InstanceAdminSandboxIssues = '/instance-administration/analysis-functions/quality-standards#setting-up-the-sandbox-feature-at-the-instance-level',
  InstanceMonitoring = '/server-update-and-maintenance/troubleshooting/performance-issues',
  IssueResolutions = '/user-guide/issues/solution-overview/#deprecated-features',
  Issues = '/user-guide/issues/introduction/',
  IssuesManaging = '/user-guide/issues/managing/',
  IssuesFromSonarQubeUpdate = '/user-guide/issues/solution-overview/#from-sonarqube-update',
  IssueStatuses = '/user-guide/issues/solution-overview/#life-cycle',
  LlmProviders = '/instance-administration/ai-features/llm-providers',
  MainBranchAnalysis = '/project-administration/maintaining-project/maintaining-the-branches-of-your-project',
  MaintainBranches = '/project-administration/maintaining-project/maintaining-the-branches-of-your-project#keep-specific-branches-from-deletion',
  McpClients = '/instance-administration/ai-features/mcp-clients',
  ManagingPortfolios = '/project-administration/managing-portfolios/',
  ManagingPortfoliosAvoidingDuplications = '/project-administration/managing-portfolios#avoiding-duplications-in-portfolios',
  MetricDefinitions = '/user-guide/code-metrics/metrics-definition/',
  PermissionTemplates = '/instance-administration/user-management/user-permissions#permission-templates',
  DashboardHistoryRetention = '/instance-administration/system-functions/housekeeping',
  ModeOverview = '/instance-administration/analysis-functions/instance-mode/instance-mode-overview',
  ModeMQR = '/instance-administration/analysis-functions/instance-mode/mqr-mode',
  ModeStandard = '/instance-administration/analysis-functions/instance-mode/standard-experience',
  Monorepos = '/project-administration/monorepos/',
  NewCodeDefinition = '/user-guide/about-new-code/',
  NewCodeRecommended = '/user-guide/about-new-code#recommended-option-depending-on-project-type',
  Overage = '/instance-administration/license-administration/overage-subscriptions',
  ProductSubscriptions = '/instance-administration/license-administration/product-subscriptions',
  PortfolioBreakdown = '/user-guide/viewing-reports/portfolios/#portfolio-breakdown',
  PortfolioManagementAllDashboards = '/user-guide/portfolio-dashboards/viewing-and-managing-dashboards',
  PortfolioManagementCreateDashboards = '/user-guide/portfolio-dashboards/creating-dashboards',
  Portfolios = '/user-guide/viewing-reports/portfolios/',
  ProjectManagementAllDashboards = '/user-guide/project-dashboards/viewing-and-managing-dashboards',
  ProjectManagementCreateDashboards = '/user-guide/project-dashboards/creating-dashboards',
  ProjectRemediationAgent = '/project-administration/ai-features/remediation-agent',
  ProjectRegulatoryReports = '/user-guide/viewing-reports/regulatory-reports/',
  PullRequestAnalysis = '/discovering/code-analysis/pull-request-analysis',
  QualityGates = '/quality-standards-administration/managing-quality-gates/introduction-to-quality-gates/',
  QualityGatesRecommendedConditions = '/quality-standards-administration/managing-quality-gates/introduction-to-quality-gates#quality-gate-and-new-code',
  RemediationAgent = '/instance-administration/ai-features/remediation-agent',
  RemediationAgentDopPermissions = '/instance-administration/ai-features/remediation-agent#devops-platform-permissions',
  Root = '/',
  RuleSeverity = '/quality-standards-administration/managing-quality-profiles/#rule-severity',
  MQRSeverity = '/instance-administration/analysis-functions/instance-mode/mqr-mode/#mqr-severity',
  RulesOverview = '/quality-standards-administration/managing-rules/rules',
  SecurityHotspots = '/user-guide/security-hotspots/',
  SecurityReports = '/user-guide/viewing-reports/security-reports/',
  ServerUpgradeRoadmap = '/server-update-and-maintenance/update/roadmap',
  SonarLintConnectedMode = '/user-guide/connected-mode/',
  SonarScanner = '/analyzing-source-code/scanners/sonarscanner/',
  SonarScannerCargo = '/analyzing-source-code/scanners/sonarscanner-for-cargo/',
  SonarScannerRequirements = '/analyzing-source-code/scanners/scanner-environment/general-requirements/',
  SonarScannerDotNet = '/analyzing-source-code/scanners/dotnet/introduction/',
  SonarScannerGradle = '/analyzing-source-code/scanners/sonarscanner-for-gradle/',
  SonarScannerMaven = '/analyzing-source-code/scanners/sonarscanner-for-maven/',
  SonarScannerNpm = '/analyzing-source-code/scanners/npm/introduction',
  SonarScannerPython = '/advanced-setup/ci-based-analysis/sonarscanner-for-python/',
  SonarWayQualityGate = '/quality-standards-administration/managing-quality-gates/introduction-to-quality-gates/#sonar-way-recommended-quality-gate',
  TestCoverage = '/analyzing-source-code/test-coverage/overview',
  Webhooks = '/discovering/integrations/webhooks',
}

export type DocLinkUnion = AgentCentricDocLink | DocLink;

export enum SonarSourceLink {
  AiCodeFixTerms = '/legal/ai-codefix-terms/',
  PrimaryAgreement = '/legal/primary-agreement/',
  PrivacyNotice = '/company/privacy/',
  RemediationAgentTerms = '/legal/sqra/',
  TermsAndConditions = '/legal/sonarqube/terms-and-conditions/',
  AdvancedSecurity = '/products/sonarqube/advanced-security/',
  ContactSales = '/products/sonarqube/contact-sales/',
  PlansAndPricing = '/plans-and-pricing/sonarqube/',
  Downloads = '/products/sonarqube/downloads/',
  VortexLegalLink = '/legal/vortex/',
  HunterLegalLink = '/legal/hunter-agent/',
  WhyUpgrade = '/products/sonarqube/why-upgrade/',
}

export const DocTitle = {
  [DocLink.BackgroundTasks]: 'About Background Tasks',
  [DocLink.CIAnalysisSetup]: 'Set up CI analysis',
  [DocLink.InstanceAdminQualityProfiles]: 'About Quality Profiles',
  [DocLink.MetricDefinitions]: 'Metric Definitions',
  [DocLink.NewCodeDefinition]: 'Defining New Code',
  [DocLink.PullRequestAnalysis]: 'Analyzing Pull Requests',
  [DocLink.SecurityReports]: 'About Security Reports',
  [DocLink.SonarLintConnectedMode]: 'SonarLint Connected Mode',
  [DocLink.Webhooks]: 'About Webhooks',
};

export type DocTitleKey = keyof typeof DocTitle;

const asDocSections = <T>(element: { [K in keyof T]: DocTitleKey[] }) => element;

export const DocSection = asDocSections({
  component_measures: [DocLink.MetricDefinitions],
  overview: [DocLink.PullRequestAnalysis, DocLink.CIAnalysisSetup, DocLink.SonarLintConnectedMode],
  pull_requests: [DocLink.PullRequestAnalysis, DocLink.SonarLintConnectedMode],
});

export type DocSectionKey = keyof typeof DocSection;

export const AlmAuthDocLinkKeys = {
  [AlmKeys.BitbucketServer]: DocLink.AlmBitBucketCloudAuth,
  [AlmKeys.GitHub]: DocLink.AlmGitHubAuth,
  [AlmKeys.GitLab]: DocLink.AlmGitLabAuth,
  saml: DocLink.AlmSamlAuth,
};
