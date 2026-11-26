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

/** DevOps platform a discovered repository / project can originate from, including unbound. */
export enum OnboardingDevopsPlatform {
  AzureDevops = 'azure_devops',
  Bitbucket = 'bitbucket',
  BitbucketCloud = 'bitbucket_cloud',
  Github = 'github',
  Gitlab = 'gitlab',
  /** Repository not bound to any ALM. */
  NotBound = 'NOT_BOUND',
}

/** ALM platforms a discovered repository / project can originate from. */
export type OnboardingAlm = Exclude<OnboardingDevopsPlatform, OnboardingDevopsPlatform.NotBound>;

/** Whether a backend platform id is one of the {@link OnboardingAlm} platforms the UI knows. */
export function isKnownPlatform(platform: string | null | undefined): platform is OnboardingAlm {
  return (
    platform !== null &&
    platform !== undefined &&
    platform !== OnboardingDevopsPlatform.NotBound &&
    Object.values<string>(OnboardingDevopsPlatform).includes(platform)
  );
}

/**
 * ALM providers that have an icon asset under `/images/alm(s)/{key}.svg`. These keys
 * must exist in each product's theme `images` map so the theme-aware icon resolver can
 * look them up without an unchecked cast.
 */
export type AlmIconKey = 'azure' | 'bitbucket' | 'github' | 'gitlab';

/**
 * Return shape of the `useAutoImportToggle` adapter hook. Declared here so both adapter
 * implementations agree on the shape without circular imports.
 */
export interface AutoImportToggle {
  /** Whether new repositories are imported automatically, as last known from the server. */
  autoImportEnabled: boolean;

  /**
   * Whether the setting was already on when the panel loaded, i.e. it is on and nothing has been
   * saved since. Lets callers greet organizations that need no action with a confirmation instead
   * of a control they have no reason to touch.
   */
  isEnabledOnFirstLoad: boolean;

  /** Whether the setting is still being fetched for the first time. */
  isLoading: boolean;

  /** Whether a change is currently being saved. */
  isPending: boolean;

  /** Undefined on products that have no organization-level auto-import setting. */
  toggleAutoImport: ((enabled: boolean) => void) | undefined;

  /** Installation-specific permissions URL */
  repositoryAccessUrl: string | undefined;
}

/**
 * The two ends of an organization's DevOps platform binding, as displayed by the onboarding
 * dashboard. Not part of any API response — the overview endpoint does not carry these names, so
 * each product resolves them through `~adapters/queries/onboarding`. Declared here so both adapter
 * implementations agree on the shape.
 */
export interface OnboardingCurrentBinding {
  /** Name of the DevOps platform organization the Sonar organization is bound to. */
  devopsOrganizationName: string;
  /** Name of the Sonar organization. */
  organizationName: string;
}

/** Number of DevOps platform configurations that exist for one ALM. */
export interface OnboardingDevopsPlatformConfigurations {
  count: number;
  platform: OnboardingAlm;
}

/** Return shape of the `useOnboardingDevopsConfigurations` adapter hook. */
export interface OnboardingDevopsConfigurations {
  /**
   * Configuration count per DevOps platform. `undefined` only on products where an organization
   * binds to a single platform (SQ-Cloud), never "not known yet" — a product that can hold several
   * reports an empty array until the split is known, so it is never mistaken for a single-binding
   * one.
   */
  byPlatform: OnboardingDevopsPlatformConfigurations[] | undefined;
}

/**
 * Response of `GET /api/v2/onboarding/overview`.
 *
 * Mirrors `OnboardingOverviewResponse` in the onboarding capability's `openapi.yaml`. One contract
 * serves both products — the capability ships as a single `onboarding-unified-app`.
 *
 * The per-project cohort breakdowns and the adoption history are not here; they live on
 * `GET /api/v2/onboarding/statistics` ({@link OnboardingStatistics}).
 */
export interface OnboardingOverview {
  /**
   * How much of an enterprise the figures cover. Only reported for enterprise scope (SQ-Cloud),
   * absent or null otherwise.
   */
  coverage?: OnboardingCoverage | null;
  /** Overall journey completion, 0-100. */
  progressPct: number;
  steps: OnboardingSteps;
}

/**
 * How much of an enterprise a response covers. Totals and percentages are computed over the
 * organizations that could be read: an unreadable organization is excluded and counted in
 * `organizationsUnavailable`, never reported as zero.
 */
export interface OnboardingCoverage {
  /** Organizations in the enterprise. */
  organizationsTotal: number;
  /** Organizations whose data could not be read for this response. */
  organizationsUnavailable: number;
}

/**
 * What the onboarding endpoints are scoped to. SQ-Server sends neither, SQ-Cloud sends the key of
 * the current organization, or the id of an enterprise to aggregate over all of its organizations.
 * The two are mutually exclusive — the backend answers 400 when both are sent.
 */
export type OnboardingScope =
  | { enterpriseId?: undefined; organizationKey?: string }
  | { enterpriseId: string; organizationKey?: undefined };

/** The three sequential steps of the onboarding journey. */
interface OnboardingSteps {
  devopsPlatforms: OnboardingDevopsPlatformsStep;
  projects: OnboardingProjectsStep;
  repositories: OnboardingRepositoriesStep;
}

interface OnboardingDevopsPlatformsStep {
  /**
   * Bound organizations per DevOps platform, largest first. Enterprise scope only, absent or null
   * otherwise. Platforms are plain ids, so one the UI doesn't know can show up.
   */
  byPlatform?: OnboardingPlatformShare[] | null;
  /**
   * Configured DevOps platform integrations. On Server this counts the instance's ALM
   * configurations; on Cloud an organization binds to at most one, so it is 0 or 1. For an
   * enterprise it is the number of bound organizations.
   */
  configured: number;
  /**
   * Organizations in scope, the denominator of `configured`. Enterprise scope only, absent or null
   * otherwise.
   */
  total?: number | null;
}

/** Bound organizations of one DevOps platform, as reported for an enterprise. */
interface OnboardingPlatformShare {
  count: number;
  percentage: number;
  /** DevOps platform id (`github`, `gitlab`, ...). Not restricted to the platforms the UI knows. */
  platform: string;
}

interface OnboardingRepositoriesStep {
  /** Null when no platform is configured, or when discovery is unavailable. */
  discovered: number | null;
  imported: number;
  /** Imported over discovered, 0-100. Null when `discovered` is null or zero. */
  percent: number | null;
}

interface OnboardingProjectsStep {
  /** Total of analyzed projects, whatever the analysis mode. */
  analyzed: number;
  /**
   * Analyzed projects split by analysis mode. Only reported on SonarQube Cloud, absent or null on
   * SonarQube Server and older backends. `ci + automatic` can be lower than `analyzed`: the
   * remainder are projects analyzed by a local scanner without CI.
   */
  analyzedByMode?: { automatic: number; ci: number } | null;
  /** Discovered repositories with no project yet. Null when `discovered` is null. */
  notImported: number | null;
  notScanned: number;
  percent: number | null;
  /** Equal to discovered repositories. Null when `discovered` is null. */
  total: number | null;
}

/** Response of `GET /api/v2/onboarding/statistics`. */
export interface OnboardingStatistics {
  /** Only reported for enterprise scope (SQ-Cloud). */
  coverage?: OnboardingCoverage | null;
  devopsPlatforms: OnboardingDevopsPlatforms;
  /** Current discovered-repository count, the chart's reference line. Null when unavailable. */
  discoveredTotal: number | null;
  /** Monthly cumulative adoption, oldest first. Empty when the scope has no projects. */
  timeline: OnboardingTimelinePoint[];
}

export interface OnboardingTimelinePoint {
  /** First instant of the month, ISO-8601 with offset. */
  date: string;
  projectsScanned: number;
  repositoriesImported: number;
}

interface OnboardingDevopsPlatforms {
  shares: OnboardingDevopsPlatformShare[];
  total: number | null;
}

interface OnboardingDevopsPlatformShare {
  count: number;
  percentage: number | null;
  platform: OnboardingDevopsPlatform;
}

/** Whether an imported project has ever been analysed. Mirrors the backend's `ScanStatus`. */
export enum OnboardingProjectScanStatus {
  NotScanned = 'NOT_SCANNED',
  Scanned = 'SCANNED',
}

/**
 * How a project is analysed. Mirrors the backend's `AnalysisMode`: `None` covers both a project
 * analysed without CI/automatic analysis (a locally run scanner) and one never analysed at all —
 * the two are told apart by {@link OnboardingProjectScanStatus}.
 */
export enum OnboardingProjectAnalysisMode {
  Automatic = 'AUTOMATIC',
  Ci = 'CI',
  None = 'NONE',
}

export enum OnboardingProjectScanHealth {
  Failed = 'FAILED',
  Healthy = 'HEALTHY',
}

export enum OnboardingProjectGateStatus {
  Failed = 'FAILED',
  NotComputed = 'NOT_COMPUTED',
  Passed = 'PASSED',
}

/**
 * "Gate status" filter dimension. Not part of the current `/onboarding/projects` contract — see
 * `PROJECT_HEALTH_FEATURE_ENABLED` in the onboarding-dashboard feature.
 */
export enum OnboardingProjectsGateStatusFilter {
  GatePassed = 'gate_passed',
  GateFailed = 'gate_failed',
  GateNotComputed = 'gate_not_computed',
}

interface OnboardingProjectsPage {
  pageIndex: number;
  pageSize: number;
  total: number;
}

export interface OnboardingProjectsResponse {
  page: OnboardingProjectsPage;
  projects: OnboardingProject[];
}

export interface OnboardingProject {
  alm: OnboardingAlm | null;
  analysisMode: OnboardingProjectAnalysisMode;
  /** Always present — the endpoint only ever lists imported projects. */
  key: string;
  lastScan?: number;
  name: string;
  path?: string;
  scanStatus: OnboardingProjectScanStatus;

  /**
   * Quality gate status. Not part of the current `/onboarding/projects` contract — every real
   * response omits it. Kept so the gate-status column/badge can switch back on via
   * `PROJECT_HEALTH_FEATURE_ENABLED` the moment the backend adds it, without a rewrite.
   */
  gateStatus?: OnboardingProjectGateStatus;
  /** Same caveat as {@link gateStatus}. */
  scanHealth?: OnboardingProjectScanHealth;

  /** Not part of the current contract — see `STALE_PROJECTS_FEATURE_ENABLED`. */
  isStale?: boolean;
}

/** The three onboarding steps, in order, that the dashboard guides users through. */
export enum JourneyStep {
  Binding = 'BINDING',
  Repositories = 'REPOSITORIES',
  Projects = 'PROJECTS',
}

/**
 * Progressive-disclosure level of the dashboard. Controls which statistics/tables are unlocked:
 * - `Unbound`: nothing bound yet — only the binding step + a locked statistics placeholder.
 * - `BoundNoImport`: bound but no repositories imported — onboarding chart + "unlock more" placeholder.
 * - `Imported`: at least one repository imported — onboarding chart + the all-projects table.
 */
export enum JourneyLevel {
  Unbound = 'UNBOUND',
  BoundNoImport = 'BOUND_NO_IMPORT',
  Imported = 'IMPORTED',
}

/**
 * View model for the onboarding dashboard, derived once from `OnboardingOverview` by
 * `deriveJourneyState`. Every field is a primitive ready for rendering.
 */
export interface JourneyState {
  activeStep: JourneyStep;
  analyze: {
    /** Analyzed projects split by analysis mode, or null when the product doesn't report it. */
    byMode: { automatic: number; ci: number } | null;
    notImported: number;
    notScanned: number;
  };
  analyzed: number;
  analyzedPct: number;
  /** Number of configured DevOps platform integrations. 0 or 1 on products that bind to one. */
  configured: number;
  discovered: number;
  /** Only set for an enterprise, where the first step counts bound organizations. */
  enterprise?: JourneyEnterpriseState;
  imported: number;
  importedPct: number;
  isBound: boolean;
  /** No repository left to import. False when discovery is unavailable: the count is unknown. */
  isFullyImported: boolean;
  level: JourneyLevel;
  notYetImported: number;
  /** Overall onboarding maturity percentage shown in the header ring, 0–100. */
  overallPct: number;
  totalProjects: number;
}

/** What the first step of the journey reports for an enterprise: organizations bound over all. */
export interface JourneyEnterpriseState {
  /** Share of the existing projects that are analyzed, 0-100. */
  analyzedPct: number;
  /** Bound organizations per DevOps platform the UI knows, largest first. */
  byPlatform: OnboardingDevopsPlatformConfigurations[];
  /** How much of the enterprise the figures cover, null when the backend doesn't say. */
  coverage: OnboardingCoverage | null;
  /**
   * Repositories found on the DevOps platforms of the organizations, or null when none of them could
   * report a count. Null is not zero: it means the total is unknown, so nothing can be said to be
   * a share of it.
   */
  discovered: number | null;
  /** Share of the discovered repositories that are imported, 0-100; null while `discovered` is null. */
  importedPct: number | null;
  /** Organizations bound to a DevOps platform. */
  organizationsBound: number;
  /** Organizations in the enterprise whose figures were read. */
  organizationsTotal: number;
  /**
   * What the analyzed projects are counted against: every project plus every discovered repository not
   * imported yet when the backend knows the latter, otherwise the projects that exist.
   */
  projectsTotal: number;
}

export enum OnboardingRepositoriesVisibility {
  All = 'ALL',
  Private = 'PRIVATE',
  Public = 'PUBLIC',
}

interface OnboardingRepositoriesPage {
  pageIndex: number;
  pageSize: number;
  total: number;
}

/** Params accepted by {@link useOnboardingRepositoriesQuery}, normalized across products. */
export interface OnboardingRepositoriesQuery {
  /** SQ-Server only: the DOP setting to scope the repository search to. */
  dopSettingId?: string;
  /** SQ-Server only: the GitHub organization to scope the repository search to. */
  githubOrganization?: string;
  pageIndex: number;
  pageSize: number;
  q?: string;
  visibility: OnboardingRepositoriesVisibility;
}

/**
 * Normalized response of the repositories adapter query. Concrete adapters fetch from different
 * transports and map into this shared shape so the feature-level `RepositoriesTable` stays product-agnostic.
 */
export interface OnboardingRepositoriesResponse {
  page: OnboardingRepositoriesPage;
  repositories: OnboardingRepository[];
}

/**
 * Normalized DevOps platform configuration entry returned by the `useOnboardingDopSettingsQuery`
 * adapter hook. On SQ-Server, each entry corresponds to a bound DOP setting the admin configured.
 */
export interface OnboardingDopSetting {
  /** Stable identifier used as the select value. */
  id: string;
  /** Human-readable label (the admin-given config key) shown in the platform dropdown. */
  key: string;
  /** The ALM platform type, used to derive the subtitle and icon. */
  type: OnboardingAlm;

  /**
   * The platform's **API** base URL, e.g. `https://api.github.com` or `https://ghe.acme.com/api/v3`.
   * Not a page a user can open — deriving a web URL from it is the adapter's job. Absent on
   * platforms that carry no URL at all (Bitbucket Cloud, which is identified by a workspace).
   */
  url?: string;
}

/**
 * `data` shape returned by both `useOnboardingDopSettingsQuery` adapter implementations. Widened
 * to include `null` so the SQ-Cloud stub can signal "platform selector not applicable" without
 * diverging from the SQ-Server hook's full `UseQueryResult` shape.
 */
export type OnboardingDopSettingsQueryData = OnboardingDopSetting[] | null;

/**
 * The platforms CI can be configured on, returned by the `useOnboardingCiPlatformsQuery` adapter hook,
 * each with the configurations to act through. A platform that lists none is acted on without
 * choosing one: the product has a single configuration for it.
 */
export type OnboardingCiPlatforms = Partial<Record<OnboardingAlm, readonly OnboardingDopSetting[]>>;

/**
 * How many projects are bound to each DevOps platform configuration, keyed by
 * {@link OnboardingDopSetting.id}. Returned by the `useOnboardingBoundProjectCountsQuery` adapter
 * hook.
 *
 * A configuration whose count could not be resolved — still in flight, or its request failed — is
 * absent from the map rather than present with a zero, so a lookup failure can never be shown as
 * "no projects".
 */
export type OnboardingBoundProjectCounts = Record<string, number>;

/**
 * Discovered repository as displayed in the "Import repositories" table. A subset of what
 * an imported project (see {@link OnboardingProject}) carries, since not-yet-imported repositories
 * have no scan/gate/coverage data.
 */
export interface OnboardingRepository {
  alm: OnboardingAlm | null;
  id: string;
  isArchived?: boolean;
  isImported: boolean;
  isPrivate: boolean;
  name: string;
  slug?: string;
}

export const ANY_PROJECTS_FILTER = 'all' as const;

export type AnalysisModeFilterValue = OnboardingProjectAnalysisMode | typeof ANY_PROJECTS_FILTER;

export interface ProjectFilterOption<T extends string> {
  labelKey: string;
  value: T;
}

/** Row order of the enterprise organizations roll-up. */
export enum OnboardingOrganizationSort {
  Name = 'NAME',
  /** Least progressed organizations first, unavailable ones last. */
  Progress = 'PROGRESS',
}

/** Which way a sort runs: the natural order of its key (A to Z, least progressed first), or the reverse. */
export enum OnboardingSortDirection {
  Ascending = 'ASC',
  Descending = 'DESC',
}

/** Whether the figures of an enterprise organization could be read. */
type OnboardingOrganizationAvailability = 'AVAILABLE' | 'UNAVAILABLE';

/** The repositories step of one organization of an enterprise. */
interface OnboardingOrganizationRepositories {
  /** Null when no platform is configured, or when discovery is unavailable. */
  discovered: number | null;
  imported: number;
  percent: number | null;
}

/** The projects step of one organization of an enterprise. */
interface OnboardingOrganizationProjects {
  analyzed: number;
  notImported: number | null;
  notScanned: number;
  percent: number | null;
  total: number | null;
}

/**
 * One organization of an enterprise. An `UNAVAILABLE` row carries no figures at all: they could not
 * be read, which is not the same as being zero.
 */
export interface OnboardingOrganizationRow {
  availability: OnboardingOrganizationAvailability;
  /** Whether the organization is bound to a DevOps organization. Unknown (false) when unavailable. */
  bound: boolean;
  /** DevOps platform id, or absent when the organization is not bound. */
  devopsPlatform?: string | null;
  key: string;
  name: string;
  /** The organization's overall journey completion, 0-100. Absent when unavailable. */
  progressPct?: number | null;
  projects?: OnboardingOrganizationProjects | null;
  repositories?: OnboardingOrganizationRepositories | null;
}

/** An administrator of an organization, as the request for admin access lists them. */
export interface OnboardingOrganizationAdmin {
  /** Absent when the administrator has none on record. */
  email?: string;
  id: string;
  login: string;
  /** The display name, which is the login for an administrator who has none. */
  name: string;
}

export interface OnboardingOrganizationAdmins {
  /** First page of administrators; `total` counts all of them. */
  admins: OnboardingOrganizationAdmin[];
  total: number;
}

/** Response of `GET /api/v2/onboarding/organizations`. */
export interface OnboardingOrganizationsResponse {
  coverage: OnboardingCoverage;
  organizations: OnboardingOrganizationRow[];
  page: OnboardingProjectsPage;
}
