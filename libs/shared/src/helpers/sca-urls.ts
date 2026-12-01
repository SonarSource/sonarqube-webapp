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

import { useLocation } from 'react-router';
import { BranchLikeBase } from '../types/branch-like';
import { MetricKey } from '../types/metrics';
import { RiskStatus } from '../types/sca';
import { getBranchLikeQuery } from './branch-like';
import {
  getStandardDefinition,
  getStandardsInformationKeyFromRegistry,
  normalizeCategory,
} from './compliance-standards-registry';
import { queryToSearchString } from './query';
import { getScaMetricUrlParams, scaFilterConditionsBySeverity } from './sca';

export const RELEASES_ROUTE_NAME = 'dependencies';
export const RISKS_ROUTE_NAME = 'dependency-risks';
export const RISKS_PROMO_ROUTE_NAME = 'dependency-risks/promo';
export const REMEDIATION_ROUTE_NAME = 'remediation';
/** The page's former path, kept only so old links redirect to REMEDIATION_ROUTE_NAME. */
export const LEGACY_LIGHTWELL_FIXABILITY_ROUTE_NAME = 'lightwell-fixability';
export const LIGHTWELL_BACKPORT_CANDIDATES_ROUTE_NAME = 'lightwell-backport-candidates';

export const LICENSE_EXTERNAL_COPYLEFT_DETAILS_LINK = 'https://blueoakcouncil.org/copyleft';

const OPTIONAL_PARAMS = [
  'id',
  'branch',
  'pullRequest',
  'newlyIntroduced',
  'imageDigest',
  'imageName',
  'imageTag',
] as const;

/** The default risk status filters when none are selected */
export const DefaultRiskStatusFilters: Partial<Record<RiskStatus, boolean>> = {
  [RiskStatus.Open]: true,
  [RiskStatus.Confirm]: true,
};

type NewParams<T extends string> = Partial<Record<T, string | boolean | number | undefined | null>>;

// Helper function to build URLs with current search parameters
function buildUrlWithCurrentParams({
  pathname,
  currentSearch = '',
  newParams = {},
  optionalParams = OPTIONAL_PARAMS,
}: {
  currentSearch?: string;
  newParams?: NewParams<string>;
  optionalParams?: Readonly<string[]>;
  pathname: string;
}) {
  const currentParams = Object.fromEntries(new URLSearchParams(currentSearch));
  const searchObject = {
    ...currentParams,
    ...newParams,
  };

  // Remove params if they are not in the required or optional list
  const allParams = new Set([...optionalParams, ...Object.keys(newParams)]);
  for (const key in searchObject) {
    if (!allParams.has(key)) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
      delete searchObject[key];
    }
  }
  return {
    pathname,
    search: queryToSearchString(searchObject),
  };
}

// Backward-compatible internal wrapper retaining original signature while adding optional baseUrl
export function getReleaseDetailsUrl(
  params: { key: string },
  currentSearch: string,
  baseUrl: string,
) {
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, `${RELEASES_ROUTE_NAME}/${params.key}`),
    currentSearch,
  });
}

export function getReleasesUrl(params: {
  baseUrl?: string;
  currentSearch?: string;
  newParams?: NewParams<(typeof OPTIONAL_PARAMS)[number]>;
}) {
  const { currentSearch, newParams, baseUrl = '/' } = params;
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, `${RELEASES_ROUTE_NAME}`),
    currentSearch,
    optionalParams: OPTIONAL_PARAMS,
    newParams,
  });
}

const RISKS_OPTIONAL_PARAMS = [
  ...OPTIONAL_PARAMS,
  'riskStatuses',
  'qualities',
  'severities',
  'fixLevels',
  'types',
  'standard',
  'standardCategory',
  'standardLevel',
  'standardVersion',
] as const;

// Only ever set explicitly (by the Lightwell fixability report's links), so deliberately not in
// RISKS_OPTIONAL_PARAMS: they must not be carried over from the current URL by other links.
const RISKS_EXPLICIT_ONLY_PARAMS = [
  'importType',
  'improvedByLightwell',
  'includeLightwell',
  'projects',
] as const;

type RisksUrlNewParams = NewParams<
  (typeof RISKS_OPTIONAL_PARAMS)[number] | (typeof RISKS_EXPLICIT_ONLY_PARAMS)[number]
>;

export function getRisksUrl(params: {
  baseUrl?: string;
  currentSearch?: string;
  enablePromo?: boolean;
  newParams?: RisksUrlNewParams;
}) {
  const baseUrl = params.baseUrl ?? '/';

  if (params.enablePromo) {
    return buildUrlWithCurrentParams({
      pathname: withBase(params.baseUrl ?? '/', RISKS_PROMO_ROUTE_NAME),
      currentSearch: params.currentSearch,
      newParams: params.newParams,
    });
  }

  /**
   * Unless the caller specifies otherwise, include the default risk status filters
   */
  const currentParams = Object.fromEntries(new URLSearchParams(params.currentSearch));
  let newStatuses = currentParams.riskStatuses ?? params.newParams?.riskStatuses;
  if (!newStatuses) {
    newStatuses = Object.keys(DefaultRiskStatusFilters).join(',');
  }

  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, `${RISKS_ROUTE_NAME}`),
    currentSearch: params.currentSearch,
    optionalParams: RISKS_OPTIONAL_PARAMS,
    newParams: {
      ...params.newParams,
      riskStatuses: newStatuses,
    },
  });
}

export function getRemediationUrl(params: {
  baseUrl?: string;
  currentSearch?: string;
  newParams?: NewParams<'id'>;
}) {
  const { currentSearch, newParams, baseUrl = '/' } = params;
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, REMEDIATION_ROUTE_NAME),
    currentSearch,
    optionalParams: OPTIONAL_PARAMS,
    newParams,
  });
}

export function getLightwellBackportCandidatesUrl(params: {
  baseUrl?: string;
  currentSearch?: string;
  newParams?: NewParams<'id'>;
}) {
  const { currentSearch, newParams, baseUrl = '/' } = params;
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, LIGHTWELL_BACKPORT_CANDIDATES_ROUTE_NAME),
    currentSearch,
    optionalParams: OPTIONAL_PARAMS,
    newParams,
  });
}

export function getRiskDetailsUrl(
  params: { riskId: string; showRiskSelector?: boolean },
  currentSearch: string,
  baseUrl: string,
) {
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, `${RISKS_ROUTE_NAME}/${params.riskId}`),
    currentSearch,
    newParams: {
      showRiskSelector: params.showRiskSelector,
    },
  });
}

export enum RiskDetailsTab {
  WHAT = 'what',
  WHERE = 'where',
  REACHABILITY = 'reachability',
  HOW = 'how',
  ACTIVITY = 'activity',
}

// Only ever pass one of metricKey or riskTypes to determine what risks to show. metricKey takes priority.
export function getRisksUrlForComponent({
  metricKey,
  componentKey,
  branchLike,
  newlyIntroduced,
  riskTypes,
  threshold,
  standard,
  standardCategory,
  standardLevel,
  standardVersion,
}: {
  branchLike?: BranchLikeBase;
  componentKey: string;
  metricKey?: MetricKey;
  newlyIntroduced?: string;
  riskTypes?: Array<string>;
  standard?: string;
  standardCategory?: string;
  standardLevel?: string;
  standardVersion?: string;
  threshold?: string;
}) {
  const newParams: RisksUrlNewParams = {
    ...(metricKey === undefined
      ? { types: riskTypes?.join(',') }
      : getScaMetricUrlParams(metricKey)),
    id: componentKey,
  };

  if (branchLike) {
    Object.assign(newParams, getBranchLikeQuery(branchLike));
  }

  if (newlyIntroduced) {
    newParams.newlyIntroduced = newlyIntroduced;
  }

  if (threshold) {
    newParams.severities = scaFilterConditionsBySeverity(threshold).join(',');
  }

  if (standard) {
    newParams.standard = standard;
  }

  if (standardCategory && standard) {
    // Normalize the category according to the standard's normalization rules from the registry
    // Use both standard and version to find the correct definition (critical for OWASP 2025 vs 2017, etc.)
    const informationKey = getStandardsInformationKeyFromRegistry(standard, standardVersion);
    const standardDefinition = getStandardDefinition(informationKey);
    const normalizedCategory = normalizeCategory(
      standardDefinition?.categoryNormalization,
      standardCategory,
    );
    newParams.standardCategory = normalizedCategory;
  } else if (standardCategory) {
    newParams.standardCategory = standardCategory;
  }

  if (standardVersion) {
    newParams.standardVersion = standardVersion;
  }

  if (standardLevel) {
    newParams.standardLevel = standardLevel;
  }

  return getRisksUrl({ newParams });
}

export function getRiskDetailsTabUrl(
  params: {
    riskId: string;
    showRiskSelector?: boolean;
    tab: RiskDetailsTab;
  },
  currentSearch: string,
  baseUrl: string,
) {
  const { riskId, showRiskSelector, tab } = params;
  return buildUrlWithCurrentParams({
    pathname: withBase(baseUrl, `${RISKS_ROUTE_NAME}/${riskId}/${tab}`),
    currentSearch,
    newParams: {
      showRiskSelector,
    },
  });
}

function withBase(baseUrl: string, path: string): string {
  const trimmedBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return `${trimmedBase}/${path}`;
}

/**
 * The SCA app might be mounted at one of several places in the app.
 * This will return the base route for the currently mounted app.
 */
export function useScaBaseUrl() {
  const { pathname } = useLocation();
  /**
   * The SCA base URL is the part of the pathName before the known routes
   * Example: /dependencies/dependency_id_1 -> /
   *          /dependency-risks -> /
   *          /some/other/path/dependencies -> /some/other/path/
   */
  for (const route of [
    RELEASES_ROUTE_NAME,
    RISKS_ROUTE_NAME,
    REMEDIATION_ROUTE_NAME,
    LEGACY_LIGHTWELL_FIXABILITY_ROUTE_NAME,
    LIGHTWELL_BACKPORT_CANDIDATES_ROUTE_NAME,
  ]) {
    const parts = pathname.split(route);
    if (parts.length > 1) {
      return parts[0];
    }
  }
  return '/';
}
