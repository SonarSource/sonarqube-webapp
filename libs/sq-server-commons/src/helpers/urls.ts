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

import { Path, To } from 'react-router';
import { getBaseUrl } from '~adapters/helpers/system';
import { PROJECT_SUMMARY_BASE_URL, PROJECT_SUMMARY_OVERALL_BASE_URL } from '~adapters/helpers/urls';
import {
  getBranchLikeQuery,
  isBranch,
  isMainBranch,
  isPullRequest,
} from '~shared/helpers/branch-like';
import { isApplication, isPortfolioLike } from '~shared/helpers/component';
import { queryToSearchString } from '~shared/helpers/query';
import { getProjectOverviewUrl } from '~shared/helpers/urls';
import { BranchLikeBase, BranchParameters } from '~shared/types/branch-like';
import { ComponentQualifier } from '~shared/types/component';
import { DEFAULT_ISSUES_QUERY } from '../components/shared/utils';
import { PROFILE_PATH } from '../constants/paths';
import { BranchLike } from '../types/branch-like';
import { MeasurePageView } from '../types/measures';
import { GraphType } from '../types/project-activity';
import { HomePage } from '../types/users';
import { SonarSourceLink } from './doc-links';
import { serializeOptionalBoolean } from './query';

export {
  getFormattingHelpUrl,
  getProjectInformationUrl,
  getProjectQualityProfileSettingsUrl,
  getRulesUrl,
} from '~adapters/helpers/urls';
export {
  getHostUrl,
  getPathUrlAsString,
  getProjectSettingsUrl,
  getRuleUrl,
} from '~shared/helpers/urls';

export interface Location {
  pathname: string;
  query?: Record<string, string | undefined | number>;
}

export enum CodeScope {
  Overall = 'overall',
  New = 'new',
}

type CodeScopeType = CodeScope.Overall | CodeScope.New;

export type Query = Location['query'];

const SONARSOURCE_COM_URL = 'https://www.sonarsource.com';
const SONARSOURCE_SUPPORT_URL = 'https://support.sonarsource.com';

export function getComponentOverviewUrl(
  componentKey: string,
  componentQualifier: ComponentQualifier | string,
  branchParameters?: BranchParameters,
  codeScope?: CodeScopeType,
) {
  if (isPortfolioLike(componentQualifier)) {
    return getPortfolioUrl(componentKey);
  }
  if (isApplication(componentQualifier) || codeScope) {
    return getProjectQueryUrl(componentKey, branchParameters, codeScope);
  }
  return {
    ...getProjectOverviewUrl(componentKey),
    search: queryToSearchString({ id: componentKey, ...branchParameters }),
  };
}

export function getComponentAdminUrl(
  componentKey: string,
  componentQualifier: ComponentQualifier | string,
) {
  if (isPortfolioLike(componentQualifier)) {
    return getPortfolioAdminUrl(componentKey);
  } else if (isApplication(componentQualifier)) {
    return getApplicationAdminUrl(componentKey);
  }
  return getProjectUrl(componentKey);
}

/**
 * Pathname of the executive report frequency settings page for a given component qualifier.
 * Only portfolios and applications have such a page; plain projects return `undefined`.
 */
export function getComponentReportSettingsPathname(
  componentQualifier: ComponentQualifier | string,
): string | undefined {
  if (isApplication(componentQualifier)) {
    return '/project/admin/application-report';
  } else if (isPortfolioLike(componentQualifier)) {
    return '/portfolio/report';
  }
  return undefined;
}

interface GetProjectUrl {
  /**
   * @deprecated Use {@link ~shared/helpers/urls#getProjectOverviewUrl} instead.
   */
  (project: string): Partial<Path>;

  // We are specifically deprecating the project-only usage of this function,
  // despite this function signature below allowing that same behavior.
  // eslint-disable-next-line @typescript-eslint/unified-signatures
  (project: string, branch?: string, codeScope?: CodeScopeType): Partial<Path>;
}

/**
 * If you only need to link to the Dashboard for a project, use {@link ~shared/helpers/urls#getProjectOverviewUrl} instead.
 */
export const getProjectUrl: GetProjectUrl = (
  project: string,
  branch?: string,
  codeScope?: CodeScopeType,
): Partial<Path> => {
  return {
    pathname:
      codeScope === CodeScope.Overall ? PROJECT_SUMMARY_OVERALL_BASE_URL : PROJECT_SUMMARY_BASE_URL,
    search: queryToSearchString({ id: project, branch }),
  };
};

export function getProjectSecurityHotspots(project: string): To {
  return {
    pathname: '/security_hotspots',
    search: queryToSearchString({ id: project }),
  };
}

export function getProjectQueryUrl(
  project: string,
  branchParameters?: BranchParameters,
  codeScope?: CodeScopeType,
): To {
  return {
    pathname:
      codeScope === CodeScope.Overall ? PROJECT_SUMMARY_OVERALL_BASE_URL : PROJECT_SUMMARY_BASE_URL,
    search: queryToSearchString({
      id: project,
      ...branchParameters,
    }),
  };
}

export function getProjectQualityGateUrl(project: string): To {
  return { pathname: '/project/quality_gate', search: queryToSearchString({ id: project }) };
}

export function getPortfolioUrl(key: string): To {
  return { pathname: '/portfolio', search: queryToSearchString({ id: key }) };
}

export function getPortfolioAdminUrl(key: string): To {
  return {
    pathname: '/project/admin/extension/governance/console',
    search: queryToSearchString({
      id: key,
      qualifier: ComponentQualifier.Portfolio,
    }),
  };
}

export function getApplicationAdminUrl(key: string): To {
  return {
    pathname: '/project/admin/extension/developer-server/application-console',
    search: queryToSearchString({ id: key }),
  };
}

export function getComponentBackgroundTaskUrl(
  componentKey: string,
  status?: string,
  taskType?: string,
): Partial<Path> {
  return {
    pathname: '/project/background_tasks',
    search: queryToSearchString({ id: componentKey, status, taskType }),
    hash: '',
  };
}

export function getBranchLikeUrl(project: string, branchLike?: BranchLike): Partial<Path> {
  if (isPullRequest(branchLike)) {
    return getPullRequestUrl(project, branchLike.key);
  } else if (isBranch(branchLike) && !isMainBranch(branchLike)) {
    return getBranchUrl(project, branchLike.name);
  }
  return getProjectUrl(project);
}

export function getBranchUrl(project: string, branch: string): Partial<Path> {
  return {
    pathname: PROJECT_SUMMARY_BASE_URL,
    search: queryToSearchString({ branch, id: project }),
  };
}

export function getPullRequestUrl(project: string, pullRequest: string): Partial<Path> {
  return {
    pathname: PROJECT_SUMMARY_BASE_URL,
    search: queryToSearchString({ id: project, pullRequest }),
  };
}

/**
 * Generate URL for a global issues page
 */
export function getIssuesUrl(query: Query): To {
  const pathname = '/issues';
  return { pathname, search: queryToSearchString(query) };
}

/**
 * Generate URL for a component's drilldown page
 */
export function getComponentDrilldownUrl(options: {
  asc?: boolean;
  branchLike?: BranchLikeBase;
  componentKey: string;
  listView?: boolean;
  metric: string;
  selectionKey?: string;
  treemapView?: boolean;
}): To {
  const { componentKey, metric, branchLike, selectionKey, treemapView, listView, asc } = options;
  const query: Query = {
    id: componentKey,
    metric,
    ...getBranchLikeQuery(branchLike),
  };
  if (treemapView) {
    query.view = 'treemap';
  }
  if (listView) {
    query.view = 'list';
    query.asc = serializeOptionalBoolean(asc);
  }
  if (selectionKey) {
    query.selected = selectionKey;
  }
  return {
    pathname: '/component_measures',
    search: queryToSearchString(query),
  };
}

export function getComponentDrilldownUrlWithSelection(
  componentKey: string,
  selectionKey: string,
  metric: string,
  branchLike?: BranchLike,
  view?: MeasurePageView,
): To {
  return getComponentDrilldownUrl({
    componentKey,
    selectionKey,
    metric,
    branchLike,
    treemapView: view === MeasurePageView.treemap,
    listView: view === MeasurePageView.list,
  });
}

export function getMeasureTreemapUrl(componentKey: string, metric: string) {
  return getComponentDrilldownUrl({ componentKey, metric, treemapView: true });
}

export function getActivityUrl(component: string, branchLike?: BranchLike, graph?: GraphType) {
  return {
    pathname: '/project/activity',
    search: queryToSearchString({
      id: component,
      graph,
      ...getBranchLikeQuery(branchLike),
    }),
  };
}

/**
 * Generate URL for a component's measure history
 */
export function getMeasureHistoryUrl(
  component: string,
  metric: string,
  branchLike?: BranchLikeBase,
) {
  return {
    pathname: '/project/activity',
    search: queryToSearchString({
      id: component,
      graph: 'custom',
      custom_metrics: metric,
      ...getBranchLikeQuery(branchLike),
    }),
  };
}

/**
 * Generate URL for a component's permissions page
 */
export function getComponentPermissionsUrl(componentKey: string): To {
  return {
    pathname: '/project_roles',
    search: queryToSearchString({ id: componentKey }),
  };
}

/**
 * Generate URL for a quality profile
 */
export const getProfilePath = (name: string, language: string) => ({
  pathname: `${PROFILE_PATH}/show`,
  search: queryToSearchString({ name, language }),
});

export function getQualityProfileUrl(name: string, language: string): To {
  return getProfilePath(name, language);
}

export function getQualityGateUrl(name: string): To {
  return {
    pathname: '/quality_gates/show/' + encodeURIComponent(name),
  };
}

/**
 * Generate URL for the project tutorial page
 */
export function getProjectTutorialLocation(
  project: string,
  selectedTutorial?: string,
): Partial<Path> {
  return {
    pathname: '/tutorials',
    search: queryToSearchString({ id: project, selectedTutorial }),
  };
}

/**
 * Generate URL for the project creation page
 */
export function getCreateProjectModeLocation(
  mode?: string,
  extraQuery: Record<string, string | undefined> = {},
): Partial<Path> {
  return {
    search: queryToSearchString({ ...extraQuery, mode }),
  };
}

export function getQualityGatesUrl(): To {
  return {
    pathname: '/quality_gates',
  };
}

export function getQualityProfilesUrl(): To {
  return {
    pathname: PROFILE_PATH,
  };
}

export function getGlobalSettingsUrl(
  category?: string,
  query?: Record<string, string | undefined | number>,
  hash?: string,
): Partial<Path> {
  return {
    pathname: '/admin/settings',
    search: queryToSearchString({ category, ...query }),
    hash,
  };
}

/**
 * Path is a literal, not imported from `ADMIN_AGENT_REMEDIATION_PATH`
 * (feature-ai-capabilities/components/routes.tsx) — commons can't depend on a feature lib. Keep
 * the two in sync by hand if the route segment ever moves.
 */
export function getAdminRemediationAgentUrl(): Partial<Path> {
  return { pathname: '/admin/agent/remediation' };
}

/**
 * Path is a literal, not imported from `ADMIN_AGENT_HUNTER_PATH`
 * (feature-ai-capabilities/components/project-hunter-agent/constants.ts) — commons can't depend
 * on a feature lib. Keep the two in sync by hand if the route segment ever moves.
 */
export function getAdminHunterAgentUrl(): Partial<Path> {
  return { pathname: '/admin/agent/hunter-agent' };
}

/**
 * Path is a literal, not imported from `ADMIN_AGENT_VORTEX_PATH`
 * (feature-ai-capabilities/components/routes.tsx) — commons can't depend on a feature lib. Keep
 * the two in sync by hand if the route segment ever moves.
 */
export function getAdminVortexUrl(): Partial<Path> {
  return { pathname: '/admin/agent/vortex' };
}

export function getCodeUrl(
  project: string,
  branchLike?: BranchLike,
  selected?: string,
  line?: number,
): Partial<Path> {
  return {
    pathname: '/code',
    search: queryToSearchString({
      id: project,
      ...getBranchLikeQuery(branchLike),
      selected,
      line: line?.toFixed(),
    }),
  };
}

export function getProjectsUrl(isFavorite = false): Partial<Path> {
  return { pathname: `/projects` + (isFavorite ? '/favorite' : '') };
}

export function getPortfoliosUrl(): Partial<Path> {
  return { pathname: '/portfolios' };
}

export function getHomePageUrl(homepage: HomePage) {
  switch (homepage.type) {
    case 'APPLICATION':
      return homepage.branch
        ? getProjectUrl(homepage.component, homepage.branch)
        : getProjectUrl(homepage.component);
    case 'PROJECT':
      return homepage.branch
        ? getBranchUrl(homepage.component, homepage.branch)
        : getProjectOverviewUrl(homepage.component);
    case 'PORTFOLIO':
      return getPortfolioUrl(homepage.component);
    case 'PORTFOLIOS':
      return '/portfolios';
    case 'MY_PROJECTS':
      return getProjectsUrl(true);
    case 'ISSUES':
    case 'MY_ISSUES':
      return { pathname: '/issues', query: DEFAULT_ISSUES_QUERY };
  }

  // should never happen, but just in case...
  return getProjectsUrl();
}

export function convertGithubApiUrlToLink(url: string) {
  return url
    .replace(/^https?:\/\/api\.github\.com/, 'https://github.com') // GH.com
    .replace(/\/api\/v\d+\/?$/, ''); // GH Enterprise
}

export function stripTrailingSlash(url: string) {
  return url.replace(/\/$/, '');
}

export function getReturnUrl(location: { hash?: string; query?: { return_to?: string } }) {
  const returnTo = location.query?.return_to;

  if (isRelativeUrl(returnTo)) {
    return returnTo + (location.hash ? location.hash : '');
  }
  return `${getBaseUrl()}/`;
}

export function isRelativeUrl(url?: string): boolean {
  const regex = new RegExp(/^\/[^/\\\s]/);
  return Boolean(url && regex.test(url));
}

export function getSafeRelativeRedirect(redirect: unknown): string | undefined {
  return typeof redirect === 'string' && isRelativeUrl(redirect) ? redirect : undefined;
}

export function convertToTo(link: string | Location) {
  if (linkIsLocation(link)) {
    return {
      pathname: link.pathname,
      search: queryToSearchString(link.query),
    } as Partial<Path>;
  }
  return link;
}

function linkIsLocation(link: string | Location): link is Location {
  return (link as Location).query !== undefined;
}

export function getSonarSourceSupportUrl(): string {
  return SONARSOURCE_SUPPORT_URL;
}

export function getSonarSourceComUrl(link?: SonarSourceLink): string {
  return link ? `${SONARSOURCE_COM_URL}${link}` : SONARSOURCE_COM_URL;
}

export function getAiCodeFixTermsOfServiceUrl(): string {
  return getSonarSourceComUrl(SonarSourceLink.AiCodeFixTerms);
}

export function getAdvancedSecurityTermsOfServiceUrl(): string {
  return getSonarSourceComUrl(SonarSourceLink.TermsAndConditions);
}

export function getPlansPricingUrl(): string {
  return getSonarSourceComUrl(SonarSourceLink.PlansAndPricing);
}
