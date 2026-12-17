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

import { DEFAULT_PERFORMANCE_LIMITS } from './architecture';

// Shared defaults define the names and value types available through both product adapters
export const sharedFeatureFlagDefaults = {
  // Off on SonarQube Server until the architecture-remediation-agent endpoint is available there.
  codenextBravoEnableArchitectureRemediation: false,
  cbomPortfolioProcessingLimit: 100,
  securityStlTaintCryptoPostureEnableCbomUpload: false,
  securityStlTaintCryptoPostureEnableCustomPolicies: false,
  designArchitectureSquadExtensionPack: false,
  designArchitectureSquadPerformanceLimits: DEFAULT_PERFORMANCE_LIMITS,
  // Replaces the projects page sidebar with the multi-select filters dropdown.
  // LaunchDarkly key: front-end-engineering-release-projects-list-redesign-26-27.
  frontEndEngineeringReleaseProjectsListRedesign2627: false,
  frontEndEngineeringReleaseSonarBrand27: false,
  // Shows the Registries tab under Container images (container registry scanning).
  // LaunchDarkly key: cloud-security-enable-container-registry-scanning-api (also gates the backend endpoints).
  cloudSecurityEnableContainerRegistryScanningApi: false,
  scaEnableGroupNotificationSubscriptions: false,
  scaEnableProhibitedLicenseExistingApprovalFixGuidance: false,
  // Shows the Remediation page under Dependency Risks for every portfolio, not only Lightwell
  // ones, and enables the Dependency Risks fix-level filter (facet, report links and reach-zero
  // links).
  // LaunchDarkly key: sca-enable-remediation-dashboard.
  scaEnableRemediationDashboard: false,
  scaKeyChangesPrView: false,
  scaShowRiskCopyAiPromptButton: false,
  // Identifies Hunter Agent issues by their producer and finding category, which also covers
  // rule-less issues. Off keeps the rule-key logic.
  // LaunchDarkly key: workflow-standards-enable-was-issues-null-rule-simulation.
  workflowStandardsEnableWasIssuesNullRuleSimulation: false,
};

export type SharedFlagSet = typeof sharedFeatureFlagDefaults;
