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

import {
  Button,
  Checkbox,
  Layout,
  MessageCallout,
  MessageVariety,
  Spinner,
  ToggleButtonGroup,
  ToggleTip,
} from '@sonarsource/echoes-react';
import { keyBy, omit, without } from 'lodash';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import A11ySkipTarget from '~shared/components/a11y/A11ySkipTarget';
import ListFooter from '~shared/components/controls/ListFooter';
import { withRouter } from '~shared/components/hoc/withRouter';
import { IssuesFilteredResultsAnnouncement } from '~shared/components/issues/IssuesFilteredResultsAnnouncement';
import { getBranchLikeQuery, isBranch, isPullRequest } from '~shared/helpers/branch-like';
import {
  STANDARDS,
  shouldOpenSonarSourceSecurityFacet,
  shouldOpenStandardsFacet,
} from '~shared/helpers/compliance-standards-registry';
import { STANDARDS_REGISTRY } from '~shared/helpers/compliance-standards-registry-definitions';
import { isPortfolioLike, isProject } from '~shared/helpers/component';
import { isDropdown } from '~shared/helpers/keyboard';
import { SoftwareQuality } from '~shared/types/clean-code-taxonomy';
import { ComponentQualifier } from '~shared/types/component';
import { Paging } from '~shared/types/paging';
import { Location, RawQuery, Router } from '~shared/types/router';
import { addons } from '~sq-server-addons/index';
import { listIssues, searchIssues } from '~sq-server-commons/api/issues';
import EmptySearch from '~sq-server-commons/components/common/EmptySearch';
import FiltersHeader from '~sq-server-commons/components/common/FiltersHeader';
import withIndexationContext, {
  WithIndexationContextProps,
} from '~sq-server-commons/components/hoc/withIndexationContext';
import withIndexationGuard from '~sq-server-commons/components/hoc/withIndexationGuard';
import { SecurityDevEditionPromoteBanner } from '~sq-server-commons/components/promotion/SecurityDevEditionPromoteBanner';
import '~sq-server-commons/components/search-navigator.css';
import { DEFAULT_ISSUES_QUERY } from '~sq-server-commons/components/shared/utils';
import withAvailableFeatures, {
  WithAvailableFeaturesProps,
} from '~sq-server-commons/context/available-features/withAvailableFeatures';
import withComponentContext from '~sq-server-commons/context/componentContext/withComponentContext';
import withCurrentUserContext from '~sq-server-commons/context/current-user/withCurrentUserContext';
import { isSameBranchLike } from '~sq-server-commons/helpers/branch-like';
import handleRequiredAuthentication from '~sq-server-commons/helpers/handleRequiredAuthentication';
import { parseIssueFromResponse } from '~sq-server-commons/helpers/issues';
import {
  isInput,
  isRadioButton,
  isShortcut,
} from '~sq-server-commons/helpers/keyboardEventHelpers';
import { KeyboardKeys } from '~sq-server-commons/helpers/keycodes';
import { translateWithParameters } from '~sq-server-commons/helpers/l10n';
import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { serializeDate } from '~sq-server-commons/helpers/query';
import { withBranchLikes } from '~sq-server-commons/queries/branch';
import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';
import { BranchLike } from '~sq-server-commons/types/branch-like';
import { Feature } from '~sq-server-commons/types/features';
import {
  ASSIGNEE_ME,
  Facet,
  FetchIssuesPromise,
  IssueListSortField,
  IssueStatus,
  IssueType,
  IssuesQuery,
  ReferencedComponent,
  ReferencedLanguage,
  ReferencedRule,
} from '~sq-server-commons/types/issues';
import { Component, Issue } from '~sq-server-commons/types/types';
import { CurrentUser, UserBase } from '~sq-server-commons/types/users';
import { mapFacetToBackendName } from '~sq-server-commons/utils/compliance-standards';
import {
  areMyIssuesSelected,
  areQueriesEqual,
  getOpen,
  getOpenIssue,
  getStoredIssueListSortField,
  parseFacets,
  parseQuery,
  saveIssueListSortField,
  saveMyIssues,
  serializeQuery,
} from '~sq-server-commons/utils/issues-utils';
import * as actions from '../actions';
import { Sidebar } from '../sidebar/Sidebar';
import '../styles.css';
import BulkChangeModal, { MAX_PAGE_SIZE } from './BulkChangeModal';
import IssueDetails from './IssueDetails';
import { IssueListSortSelect } from './IssueListSortSelect';
import IssueSandboxCallout from './IssueSandboxCallout';
import IssuesList from './IssuesList';
import IssuesListTitle from './IssuesListTitle';
import { IssuesPageTemplate } from './IssuesPageTemplate';
import NoIssues from './NoIssues';
import NoMyIssues from './NoMyIssues';
import PageActions from './PageActions';

interface Props extends WithIndexationContextProps, WithAvailableFeaturesProps {
  branchLike?: BranchLike;
  branchLikes?: BranchLike[];
  component?: Component;
  currentUser: CurrentUser;
  isFetchingBranch?: boolean;
  isStandard?: boolean;
  location: Location;
  router: Router;
}
export interface State {
  bulkChangeModal: boolean;
  checkAll?: boolean;
  checked: string[];
  effortTotal?: number;
  facets: Record<string, Facet>;
  issues: Issue[];
  loading: boolean;
  loadingFacets: Record<string, boolean>;
  loadingMore: boolean;
  locationsNavigator: boolean;
  myIssues: boolean;
  openFacets: Record<string, boolean>;
  openIssue?: Issue;
  openPopup?: { issue: string; name: string };
  paging?: Paging;
  query: IssuesQuery;
  referencedComponentsById: Record<string, ReferencedComponent>;
  referencedComponentsByKey: Record<string, ReferencedComponent>;
  referencedLanguages: Record<string, ReferencedLanguage>;
  referencedRules: Record<string, ReferencedRule>;
  referencedUsers: Record<string, UserBase>;
  selected?: string;
  selectedFlowIndex?: number;
  selectedLocationIndex?: number;
  showSecurityDevPromotion: boolean;
  showVariantsFilter: boolean;
}

enum TOGGLE_OPTION {
  MyIssues = 'my-issues',
  All = 'all',
}

// When opening a specific issue, number of issues to fetch through pagination before loading it specifically
const MAX_INITAL_FETCH = 400;
const VARIANTS_FACET = 'codeVariants';
const ISSUES_PAGE_SIZE = 100;

export class App extends React.PureComponent<Props, State> {
  intl = getIntl();
  mounted = false;
  requiresInitialFetch = false;
  bulkButtonRef: React.RefObject<HTMLButtonElement | null>;

  constructor(props: Props) {
    super(props);
    const query = parseQuery(props.location.query, props.component?.needIssueSync);
    this.bulkButtonRef = React.createRef();
    const hasFilterFromOtherMode = props.isStandard
      ? query.impactSoftwareQualities.length !== 0 || query.impactSeverities.length !== 0
      : query.types.length !== 0 || query.severities.length !== 0;

    const standardsWithFilters = STANDARDS_REGISTRY.filter((standard) => {
      const queryValue = query[standard.queryProp as keyof IssuesQuery];
      return Array.isArray(queryValue) && queryValue.length > 0;
    });
    const hasStandardsFilters = standardsWithFilters.length > 0;

    const standardsOpenFacets: Record<string, boolean> = {};
    if (hasStandardsFilters) {
      standardsOpenFacets[STANDARDS] = true;
      // Open the specific child facets that have filters
      standardsWithFilters.forEach((standard) => {
        standardsOpenFacets[standard.queryProp] = true;
      });
    }

    const shouldOpenStandards = hasStandardsFilters || shouldOpenStandardsFacet({}, query);

    this.state = {
      bulkChangeModal: false,
      checked: [],
      facets: {},
      issues: [],
      loading: true,
      loadingFacets: {},
      loadingMore: false,
      locationsNavigator: false,
      myIssues: areMyIssuesSelected(props.location.query),
      openFacets: hasFilterFromOtherMode
        ? standardsOpenFacets
        : {
            impactSoftwareQualities: true,
            severities: true,
            types: true,
            impactSeverities: true,
            standards: shouldOpenStandards,
            ...standardsOpenFacets,
          },
      query,
      referencedComponentsById: {},
      referencedComponentsByKey: {},
      referencedLanguages: {},
      referencedRules: {},
      referencedUsers: {},
      selected: getOpen(props.location.query),
      showVariantsFilter: false,
      showSecurityDevPromotion: false,
    };
  }

  static getDerivedStateFromProps(props: Props, state: State) {
    const {
      location: { query },
      component: { needIssueSync } = {},
    } = props;

    return {
      myIssues: areMyIssuesSelected(query),
      openIssue: getOpenIssue(props, state.issues),
      query: parseQuery(query, needIssueSync),
    };
  }

  componentDidMount() {
    this.mounted = true;

    if (this.state.myIssues && !this.props.currentUser.isLoggedIn) {
      handleRequiredAuthentication();
      return;
    }

    // No sort in the URL yet: default to the stored preference (or the mode-aware default), and
    // make that default explicit in the URL so it's reflected in the sort control and stays
    // stable on reload. Deferred to a microtask - replacing the location synchronously here, while
    // the component is still mounting, re-triggers route matching before the fetch below gets a
    // chance to start.
    if (!this.props.router.searchParams.has('s')) {
      const sort = this.rawValueForField(getStoredIssueListSortField() ?? 'PRIORITY');
      Promise.resolve()
        .then(() => {
          if (this.mounted) {
            this.props.router.replace({
              pathname: this.props.location.pathname,
              query: { ...this.props.location.query, s: sort },
            });
          }
        })
        .catch(() => undefined);
    }

    this.attachShortcuts();

    if (!this.props.isFetchingBranch) {
      this.fetchFirstIssues(true).catch(() => undefined);
    } else {
      this.requiresInitialFetch = true;
    }
  }

  componentDidUpdate(prevProps: Props) {
    const { query } = this.props.location;
    const { query: prevQuery } = prevProps.location;
    const { openIssue } = this.state;

    // Check if security development promotion banner should be shown
    // Both for mqr and standard experience
    // when user has changed filter
    const prevParsedQuery = parseQuery(prevQuery);
    const parsedQuery = parseQuery(query);
    if (
      (parsedQuery.impactSoftwareQualities.includes(SoftwareQuality.Security) &&
        !prevParsedQuery.impactSoftwareQualities.includes(SoftwareQuality.Security)) ||
      (parsedQuery.types.includes(IssueType.Vulnerability) &&
        !prevParsedQuery.types.includes(IssueType.Vulnerability))
    ) {
      this.setState({ showSecurityDevPromotion: true });
    }

    if (this.requiresInitialFetch && !this.props.isFetchingBranch) {
      this.requiresInitialFetch = false;
      this.fetchFirstIssues(true).catch(() => undefined);
      return;
    }

    // `sort` is a regular field of the parsed IssuesQuery, so a dropdown-driven `s` update (or a
    // genuine navigation landing on a different one) is already covered by areQueriesEqual below -
    // no separate tracking needed.
    if (
      prevProps.component !== this.props.component ||
      !isSameBranchLike(prevProps.branchLike, this.props.branchLike) ||
      !areQueriesEqual(prevQuery, query) ||
      areMyIssuesSelected(prevQuery) !== areMyIssuesSelected(query)
    ) {
      if (this.props.isFetchingBranch) {
        this.requiresInitialFetch = true;
        this.setState({ checkAll: false, checked: [], loading: true });
      } else {
        this.fetchFirstIssues(false).catch(() => undefined);
        this.setState({ checkAll: false });
      }
    } else if (openIssue && openIssue.key !== this.state.selected) {
      this.setState({
        locationsNavigator: true,
        selected: openIssue.key,
        selectedFlowIndex: 0,
        selectedLocationIndex: undefined,
      });
    }
  }

  componentWillUnmount() {
    this.detachShortcuts();
    this.mounted = false;
  }

  attachShortcuts() {
    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('keyup', this.handleKeyUp);
  }

  detachShortcuts() {
    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('keyup', this.handleKeyUp);
  }

  handleKeyDown = (event: KeyboardEvent) => {
    // Ignore if modal is open
    if (this.state.bulkChangeModal) {
      return;
    }

    if (isInput(event) || isShortcut(event) || isDropdown(event) || isRadioButton(event)) {
      return;
    }

    if (event.key === KeyboardKeys.Alt) {
      event.preventDefault();
      this.setState(actions.enableLocationsNavigator);

      return;
    }

    switch (event.key) {
      case KeyboardKeys.DownArrow: {
        event.preventDefault();

        if (event.altKey) {
          this.selectNextLocation();
        } else {
          this.selectNextIssue();
        }

        break;
      }
      case KeyboardKeys.UpArrow: {
        event.preventDefault();

        if (event.altKey) {
          this.selectPreviousLocation();
        } else {
          this.selectPreviousIssue();
        }

        break;
      }
      case KeyboardKeys.LeftArrow: {
        event.preventDefault();

        if (event.altKey) {
          this.selectPreviousFlow();
        } else {
          this.closeIssue();
        }

        break;
      }
      case KeyboardKeys.RightArrow: {
        event.preventDefault();

        if (event.altKey) {
          this.selectNextFlow();
        } else {
          this.openSelectedIssue();
        }

        break;
      }
    }
  };

  handleKeyUp = (event: KeyboardEvent) => {
    if (event.key === KeyboardKeys.Alt) {
      this.setState(actions.disableLocationsNavigator);
    }
  };

  getSelectedIndex() {
    const { issues = [], selected } = this.state;
    const index = issues.findIndex((issue) => issue.key === selected);

    return index !== -1 ? index : undefined;
  }

  selectNextIssue = () => {
    const { issues } = this.state;
    const selectedIndex = this.getSelectedIndex();

    if (selectedIndex !== undefined && selectedIndex < issues.length - 1) {
      if (this.state.openIssue) {
        this.openIssue(issues[selectedIndex + 1].key);
      } else {
        this.setState({
          selected: issues[selectedIndex + 1].key,
          selectedFlowIndex: undefined,
          selectedLocationIndex: undefined,
        });
      }
    }
  };

  selectPreviousIssue = () => {
    const { issues } = this.state;
    const selectedIndex = this.getSelectedIndex();

    if (selectedIndex !== undefined && selectedIndex > 0) {
      if (this.state.openIssue) {
        this.openIssue(issues[selectedIndex - 1].key);
      } else {
        this.setState({
          selected: issues[selectedIndex - 1].key,
          selectedFlowIndex: undefined,
          selectedLocationIndex: undefined,
        });
      }
    }
  };

  openIssue = (issueKey: string) => {
    const path = {
      pathname: this.props.location.pathname,
      query: {
        ...serializeQuery(this.state.query),
        ...getBranchLikeQuery(this.props.branchLike),
        id: this.props.component?.key,
        myIssues: this.state.myIssues ? 'true' : undefined,
        open: issueKey,
      },
    };

    if (this.state.openIssue) {
      if (path.query.open && path.query.open === this.state.openIssue.key) {
        this.setState({
          locationsNavigator: false,
          selectedLocationIndex: -1,
        });
      } else {
        this.props.router.replace(path);
      }
    } else {
      this.props.router.push(path);
    }
  };

  selectIssue = (issueKey: string) => {
    this.setState({
      selected: issueKey,
      selectedFlowIndex: 0,
      selectedLocationIndex: undefined,
    });
  };

  closeIssue = () => {
    if (this.state.query) {
      this.props.router.push({
        pathname: this.props.location.pathname,
        query: {
          ...serializeQuery(this.state.query),
          ...getBranchLikeQuery(this.props.branchLike),
          id: this.props.component?.key,
          myIssues: this.state.myIssues ? 'true' : undefined,
          open: undefined,
        },
      });
    }
  };

  openSelectedIssue = () => {
    const { selected } = this.state;

    if (selected) {
      this.openIssue(selected);
    }
  };

  createdAfterIncludesTime = () => Boolean(this.props.location.query.createdAfter?.includes('T'));

  get defaultSort() {
    return this.props.isStandard ? 'TYPE_SEVERITY' : 'IMPACT_RANK';
  }

  rawValueForField = (field: IssueListSortField): string =>
    field === 'PRIORITY' ? this.defaultSort : field;

  sortFieldForRaw = (raw: string): IssueListSortField | undefined => {
    if (raw === 'FILE_LINE' || raw === 'CREATION_DATE') {
      return raw;
    }
    return raw === this.defaultSort ? 'PRIORITY' : undefined;
  };

  fetchIssuesHelper = async (query: RawQuery) => {
    if (this.props.component?.needIssueSync) {
      const response = await listIssues(query);
      const parsedIssues = response.issues.map((issue) =>
        parseIssueFromResponse(issue, response.components, undefined, response.rules),
      );
      return { ...response, issues: parsedIssues } as FetchIssuesPromise;
    }

    const response = await searchIssues({
      ...query,
      additionalFields: '_all',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    const parsedIssues = response.issues.map((issue) =>
      parseIssueFromResponse(issue, response.components, response.users, response.rules),
    );
    return { ...response, issues: parsedIssues } as FetchIssuesPromise;
  };

  fetchIssues = (
    additional: RawQuery,
    requestFacets = false,
    firstRequest = false,
  ): Promise<FetchIssuesPromise> => {
    const { component } = this.props;
    const { myIssues, openFacets, query } = this.state;

    let facets = requestFacets
      ? Array.from(
          new Set(
            Object.keys(openFacets)
              .filter((facet) => facet !== STANDARDS && openFacets[facet])
              .map((facet) => mapFacetToBackendName(facet)),
          ),
        ).join(',')
      : undefined;

    if (firstRequest && isProject(component?.qualifier)) {
      facets = facets ? `${facets},${VARIANTS_FACET}` : VARIANTS_FACET;
    }

    const serializedQuery = serializeQuery(query);

    const parameters: Record<string, string | undefined> = component?.needIssueSync
      ? {
          ...getBranchLikeQuery(this.props.branchLike, true),
          project: component?.key,
          s: this.defaultSort,
          ...serializedQuery,
          ps: `${ISSUES_PAGE_SIZE}`,
          ...additional,
        }
      : {
          ...getBranchLikeQuery(this.props.branchLike),
          components: component?.key,
          s: this.defaultSort,
          ...serializedQuery,
          ps: `${ISSUES_PAGE_SIZE}`,
          facets,
          ...additional,
        };

    if (query.createdAfter !== undefined && this.createdAfterIncludesTime()) {
      parameters.createdAfter = serializeDate(query.createdAfter);
    }

    // Newest-first is more useful than the API's default ascending order for creation date.
    if (query.sort === 'CREATION_DATE') {
      Object.assign(parameters, { asc: 'false' });
    }

    if (myIssues) {
      Object.assign(parameters, { assignees: ASSIGNEE_ME });
    }

    return this.fetchIssuesHelper(parameters);
  };

  async fetchFirstIssues(firstRequest: boolean) {
    const prevQuery = this.props.location.query;
    const openIssueKey = getOpen(this.props.location.query);

    this.setState({ checked: [], loading: true });

    let response: FetchIssuesPromise;
    if (openIssueKey !== undefined) {
      response = await this.fetchIssuesUntil(openIssueKey);
    } else {
      response = await this.fetchIssues({}, true, firstRequest);
    }

    try {
      return this.parseFirstIssues(response, firstRequest, prevQuery);
    } catch (error) {
      if (this.mounted && areQueriesEqual(prevQuery, this.props.location.query)) {
        this.setState({ loading: false });
      }
      return [];
    }
  }

  parseFirstIssues = (response: FetchIssuesPromise, firstRequest: boolean, prevQuery: RawQuery) => {
    const { effortTotal, facets, issues, paging, ...other } = response;

    if (this.mounted && areQueriesEqual(prevQuery, this.props.location.query)) {
      const openIssue = getOpenIssue(this.props, issues);
      let selected: string | undefined = undefined;

      if (issues.length > 0) {
        selected = openIssue ? openIssue.key : issues[0].key;
      }

      this.setState(({ showVariantsFilter }) => ({
        effortTotal,
        facets: parseFacets(facets),
        issues,
        loading: false,
        locationsNavigator: true,
        openIssue,
        paging,
        referencedComponentsById: keyBy(other.components, 'uuid'),
        referencedComponentsByKey: keyBy(other.components, 'key'),
        referencedLanguages: keyBy(other.languages, 'key'),
        referencedRules: keyBy(other.rules, 'key'),
        referencedUsers: keyBy(other.users, 'login'),
        selected,
        selectedFlowIndex: 0,
        selectedLocationIndex: undefined,
        showVariantsFilter: firstRequest
          ? Boolean(facets?.find((f) => f.property === VARIANTS_FACET)?.values.length)
          : showVariantsFilter,
      }));
    }

    return issues;
  };

  fetchIssuesUntil = async (issueKey: string): Promise<FetchIssuesPromise> => {
    let issueOfInterest: Issue | undefined;
    const allIssues: Issue[] = [];

    // Try and find issue of interest in the first pages of issues. Stop if we find it.
    let currentPage = 1;
    let lastResponse: FetchIssuesPromise;
    do {
      // eslint-disable-next-line no-await-in-loop
      const response = await this.fetchIssues({ p: currentPage });
      allIssues.push(...response.issues);
      lastResponse = response;

      issueOfInterest = response.issues.find((issue) => issue.key === issueKey);
      if (issueOfInterest) {
        return { ...response, issues: allIssues };
      }

      currentPage++;
    } while (currentPage <= MAX_INITAL_FETCH / ISSUES_PAGE_SIZE);

    // If we could not find the issue, we load it specifically and prepend it to the list
    const {
      issues: [issue],
    } = await this.fetchIssuesHelper({ issues: issueKey });
    return {
      ...lastResponse,
      issues: [issue, ...allIssues],
      // Use last paging object we got from the previous requests and patch it with this issue
      paging: {
        ...lastResponse.paging,
        total: lastResponse.paging.total + 1,
      },
    };
  };

  fetchMoreIssues = async () => {
    const { paging, issues } = this.state;

    if (!paging) {
      throw new Error('Paging is not defined');
    }

    this.setState({ checkAll: false, loadingMore: true });

    try {
      const response = await this.fetchIssues({ p: paging.pageIndex + 1 });

      // In some cases, we can get an issue that we already have in the list as the first issue
      // When this happens, we filter it out
      // @see this.fetchIssuesUntil
      const firstIssueKey = issues[0]?.key;
      response.issues = response.issues.filter((issue) => issue.key !== firstIssueKey);

      if (this.mounted) {
        this.setState((state) => ({
          issues: [...state.issues, ...response.issues],
          loadingMore: false,
          paging: response.paging,
        }));
      }
    } catch (error) {
      if (this.mounted) {
        this.setState({ loadingMore: false });
      }
    }
  };

  fetchFacet = (facet: string) => {
    return this.fetchIssues({ ps: 1, facets: mapFacetToBackendName(facet) }, false).then(
      ({ facets, ...other }) => {
        if (this.mounted) {
          this.setState((state) => ({
            facets: { ...state.facets, ...parseFacets(facets) },
            loadingFacets: omit(state.loadingFacets, facet),
            referencedComponentsById: {
              ...state.referencedComponentsById,
              ...keyBy(other.components, 'uuid'),
            },
            referencedComponentsByKey: {
              ...state.referencedComponentsByKey,
              ...keyBy(other.components, 'key'),
            },
            referencedLanguages: {
              ...state.referencedLanguages,
              ...keyBy(other.languages, 'key'),
            },
            referencedRules: { ...state.referencedRules, ...keyBy(other.rules, 'key') },
            referencedUsers: { ...state.referencedUsers, ...keyBy(other.users, 'login') },
          }));
        }
      },
      () => {
        /* Do nothing */
      },
    );
  };

  isFiltered = () => {
    // sort is excluded: it defaults to an explicit value in the URL, which must not by itself
    // count as "filtered".
    const serialized = omit(serializeQuery(this.state.query), 's');

    return !areQueriesEqual(serialized, DEFAULT_ISSUES_QUERY);
  };

  getCheckedIssues = () => {
    const issues = this.state.checked
      .map((checked) => this.state.issues.find((issue) => issue.key === checked))
      .filter((issue): issue is Issue => issue !== undefined);

    const paging = { pageIndex: 1, pageSize: issues.length, total: issues.length };

    return Promise.resolve({ issues, paging });
  };

  getCheckedIssuesCount = (checked: string[], checkAll = false, paging?: Paging) => {
    let count;

    if (checkAll && paging && !this.props.component?.needIssueSync) {
      count = paging.total > MAX_PAGE_SIZE ? MAX_PAGE_SIZE : paging.total;
    } else {
      count = Math.min(checked.length, MAX_PAGE_SIZE);
    }

    return count;
  };

  getButtonLabel = (checked: string[], checkAll = false, paging?: Paging) => {
    if (checked.length === 0) {
      return getIntl().formatMessage({ id: 'bulk_change' });
    }

    return translateWithParameters(
      'issues.bulk_change_X_issues',
      this.getCheckedIssuesCount(checked, checkAll, paging),
    );
  };

  handleFilterChange = (changes: Partial<IssuesQuery>) => {
    this.props.router.push({
      pathname: this.props.location.pathname,
      query: {
        ...serializeQuery({ ...this.state.query, ...changes }),
        ...getBranchLikeQuery(this.props.branchLike),
        id: this.props.component?.key,
        myIssues: this.state.myIssues ? 'true' : undefined,
      },
    });

    this.setState(({ openFacets }) => ({
      openFacets: {
        ...openFacets,
        sonarsourceSecurity: shouldOpenSonarSourceSecurityFacet(openFacets, changes),
        standards: shouldOpenStandardsFacet(openFacets, changes),
      },
    }));
  };

  handleMyIssuesChange = (value: TOGGLE_OPTION) => {
    this.closeFacet('assignees');

    if (!this.props.component) {
      saveMyIssues(value === TOGGLE_OPTION.MyIssues);
    }

    this.props.router.push({
      pathname: this.props.location.pathname,
      query: {
        ...serializeQuery({ ...this.state.query, assigned: true, assignees: [] }),
        ...getBranchLikeQuery(this.props.branchLike),
        id: this.props.component?.key,
        myIssues: value === TOGGLE_OPTION.MyIssues ? 'true' : undefined,
      },
    });
  };

  // Only persists to localStorage on an explicit dropdown selection, never on the soft-redirect
  // that fills in a missing `s` param. Doesn't setState/fetch directly - componentDidUpdate picks
  // up the resulting `s` change once the router applies it, the same path a plain navigation uses.
  handleSortFieldChange = (sortField: IssueListSortField) => {
    saveIssueListSortField(sortField);
    this.props.router.replace({
      pathname: this.props.location.pathname,
      query: { ...this.props.location.query, s: this.rawValueForField(sortField) },
    });
  };

  loadSearchResultCount = (property: string, changes: Partial<IssuesQuery>) => {
    const { component } = this.props;
    const { myIssues, query } = this.state;

    const serializedQuery = serializeQuery({ ...query, ...changes });

    const parameters = {
      ...getBranchLikeQuery(this.props.branchLike),
      components: component?.key,
      facets: mapFacetToBackendName(property),
      s: this.defaultSort,
      ...serializedQuery,
      ps: 1,
    };

    if (myIssues) {
      Object.assign(parameters, { assignees: ASSIGNEE_ME });
    }

    return this.fetchIssuesHelper(parameters).then(({ facets }) => parseFacets(facets)[property]);
  };

  closeFacet = (property: string) => {
    this.setState((state) => ({
      openFacets: { ...state.openFacets, [property]: false },
    }));
  };

  handleFacetToggle = (property: string) => {
    this.setState((state) => {
      const willOpenProperty = !state.openFacets[property];

      const newState = {
        loadingFacets: state.loadingFacets,
        openFacets: { ...state.openFacets, [property]: willOpenProperty },
      };

      // Try to open sonarsource security "subfacet" by default if the standard facet is open
      if (willOpenProperty && property === STANDARDS) {
        newState.openFacets.sonarsourceSecurity = shouldOpenSonarSourceSecurityFacet(
          newState.openFacets,
          state.query,
        );

        // Force loading of sonarsource security facet data
        property = newState.openFacets.sonarsourceSecurity ? 'sonarsourceSecurity' : property;
      }

      // No need to load facets data for standard facet
      if (property !== STANDARDS && !state.facets[property]) {
        newState.loadingFacets[property] = true;

        this.fetchFacet(property).catch(() => undefined);
      }

      return newState;
    });
  };

  handleReset = () => {
    this.props.router.push({
      pathname: this.props.location.pathname,
      query: {
        ...DEFAULT_ISSUES_QUERY,
        ...getBranchLikeQuery(this.props.branchLike),
        id: this.props.component?.key,
        myIssues: this.state.myIssues ? 'true' : undefined,
      },
    });
  };

  handlePopupToggle = (issue: string, popupName: string, open: boolean | undefined = undefined) => {
    this.setState((state: State) => {
      const { openPopup } = state;
      const samePopup = openPopup?.name === popupName && openPopup.issue === issue;

      if (open !== false && !samePopup) {
        return { ...state, openPopup: { issue, name: popupName } };
      } else if (open !== true && samePopup) {
        return { ...state, openPopup: undefined };
      }

      return state;
    });
  };

  handleIssueCheck = (issue: string) => {
    this.setState((state) => ({
      checkAll: false,
      checked: state.checked.includes(issue)
        ? without(state.checked, issue)
        : [...state.checked, issue],
    }));
  };

  handleIssueChange = (issue: Issue) => {
    const { openFacets } = this.state;
    // The idea is once issue is handle by a react-query we would update only
    // the facet affected by the issue change. Right now it is too complexe to do so.
    Object.entries(openFacets)
      .filter(([facet]) => facet !== STANDARDS)
      .forEach(([facet, isOpen]) => {
        if (isOpen) {
          this.fetchFacet(facet);
        }
      });
    this.setState((state) => ({
      issues: state.issues.map((candidate) => (candidate.key === issue.key ? issue : candidate)),
    }));
  };

  handleOpenBulkChange = () => {
    this.setState({ bulkChangeModal: true });
  };

  handleCloseBulkChange = () => {
    this.setState({ bulkChangeModal: false }, () => {
      if (this.bulkButtonRef.current) {
        this.bulkButtonRef.current.focus();
      }
    });
  };

  clearCheckedIssues = () => {
    this.setState({ checkAll: false, checked: [] });
  };

  /**
   * Keeps every issue that still needs user action selected — the ones whose agent job failed
   * plus the ones no job was ever created for (agent-unsupported, or beyond the agent cap) — so
   * the retry the partial-success toast asks for cannot re-submit the jobs that already landed.
   * `checkAll` is dropped because the selection no longer covers every issue.
   */
  narrowCheckedIssues = (issueKeys: string[]) => {
    this.setState({ checkAll: false, checked: issueKeys });
  };

  handleBulkChangeDone = () => {
    this.clearCheckedIssues();
    this.fetchFirstIssues(false).catch(() => undefined);
    this.handleCloseBulkChange();
  };

  selectLocation = (index: number) => {
    const { selectedLocationIndex } = this.state;

    if (index === selectedLocationIndex) {
      this.setState({ selectedLocationIndex: undefined }, () => {
        this.setState({ selectedLocationIndex: index });
      });
    } else {
      this.setState(({ openIssue }) => {
        if (openIssue) {
          return { locationsNavigator: true, selectedLocationIndex: index };
        }

        return null;
      });
    }
  };

  selectNextLocation = () => {
    this.setState(actions.selectNextLocation);
  };

  selectPreviousLocation = () => {
    this.setState(actions.selectPreviousLocation);
  };

  handleCheckAll = (checked: boolean) => {
    if (checked) {
      this.setState((state) => ({
        checkAll: true,
        checked: state.issues.map((issue) => issue.key),
      }));
    } else {
      this.setState({ checkAll: false, checked: [] });
    }
  };

  selectFlow = (index?: number) => {
    this.setState(actions.selectFlow(index));
  };

  selectNextFlow = () => {
    this.setState(actions.selectNextFlow);
  };

  selectPreviousFlow = () => {
    this.setState(actions.selectPreviousFlow);
  };

  /** The project key to gate remediation-agent UI on, or `undefined` if it shouldn't be shown. */
  getRemediationAgentProjectKey(): string | undefined {
    const { component, currentUser, hasFeature } = this.props;

    // Assignment always needs an authenticated user, so anonymous visitors on a public project
    // must not be offered any agent action they could only fail to complete.
    if (
      !currentUser.isLoggedIn ||
      !hasFeature(Feature.RemediationAgent) ||
      !component?.key ||
      !isProject(component.qualifier)
    ) {
      return undefined;
    }

    return component.key;
  }

  /** Branch the issues are listed on, or `undefined` on a pull request-scoped view. */
  get listedBranch(): string | undefined {
    const { branchLike } = this.props;
    return isBranch(branchLike) ? branchLike.name : undefined;
  }

  /**
   * Project key for the per-issue agent actions — the list rows and the open-issue header — or
   * `undefined` when they shouldn't render. Pull requests are excluded: their whole-PR agent
   * action lives on the pull request overview page instead.
   */
  getRemediationAgentIssueActionProjectKey(): string | undefined {
    return isPullRequest(this.props.branchLike) ? undefined : this.getRemediationAgentProjectKey();
  }

  renderBulkChange() {
    const { branchLike, component, currentUser } = this.props;
    const { checkAll, bulkChangeModal, checked, issues, paging } = this.state;

    const isAllChecked = checked.length > 0 && issues.length === checked.length;
    const thirdState = checked.length > 0 && !isAllChecked;
    const isChecked = isAllChecked || thirdState;

    if (!currentUser.isLoggedIn) {
      return null;
    }

    const pullRequestKey = isPullRequest(branchLike) ? branchLike.key : undefined;
    const branch = this.listedBranch;
    const remediationAgentProjectKey = this.getRemediationAgentProjectKey();

    return (
      <div className="sw:float-left sw:flex sw:items-center">
        <Checkbox
          ariaLabel={getIntl().formatMessage({ id: 'issues.select_all_issues' })}
          checked={thirdState ? 'indeterminate' : isChecked}
          className="sw:ml-4 sw:mr-3"
          id="issues-selection"
          isDisabled={issues.length === 0}
          onCheck={this.handleCheckAll}
          title={getIntl().formatMessage({ id: 'issues.select_all_issues' })}
        />

        <div className="sw:flex sw:gap-2">
          <Button
            id="issues-bulk-change"
            isDisabled={checked.length === 0}
            onClick={this.handleOpenBulkChange}
            ref={this.bulkButtonRef}
          >
            {this.getButtonLabel(checked, checkAll, paging)}
          </Button>

          {remediationAgentProjectKey && addons.remediationAgent && (
            <addons.remediationAgent.BacklogJobAssignButton
              allIssues={issues}
              branch={branch}
              checkedKeys={checked}
              onAssignSuccess={this.clearCheckedIssues}
              onPartialSuccess={this.narrowCheckedIssues}
              projectKey={remediationAgentProjectKey}
              pullRequestKey={pullRequestKey}
            />
          )}
        </div>

        {bulkChangeModal && (
          <BulkChangeModal
            fetchIssues={
              checkAll && !component?.needIssueSync ? this.fetchIssues : this.getCheckedIssues
            }
            needIssueSync={component?.needIssueSync}
            onClose={this.handleCloseBulkChange}
            onDone={this.handleBulkChangeDone}
          />
        )}
      </div>
    );
  }

  renderFacets() {
    const { component, currentUser, branchLike } = this.props;
    const { canBrowseAllChildProjects, qualifier = ComponentQualifier.Project } = component ?? {};
    const {
      facets,
      loadingFacets,
      myIssues,
      openFacets,
      query,
      referencedComponentsById,
      referencedComponentsByKey,
      referencedLanguages,
      referencedRules,
      referencedUsers,
      showVariantsFilter,
    } = this.state;

    return (
      <Layout.AsideLeft className="it__layout-page-filters" size="medium">
        <nav aria-label={this.intl.formatMessage({ id: 'filters' })} data-testid="issues-nav-bar">
          <A11ySkipTarget
            anchor="issues_sidebar"
            label={getIntl().formatMessage({ id: 'issues.skip_to_filters' })}
            weight={10}
          />

          {!canBrowseAllChildProjects && isPortfolioLike(qualifier) && (
            <MessageCallout className="it__portfolio_warning sw:pb-4" variety="warning">
              <span className="sw:flex sw:items-center sw:text-nowrap">
                <FormattedMessage id="issues.not_all_issue_show" />
                <ToggleTip
                  className="sw:ml-1"
                  description={<FormattedMessage id="issues.not_all_issue_show_why" />}
                />
              </span>
            </MessageCallout>
          )}

          {currentUser.isLoggedIn && !component?.needIssueSync && (
            <div className="sw:flex sw:justify-start sw:mb-4">
              <ToggleButtonGroup
                onChange={this.handleMyIssuesChange}
                options={[
                  {
                    value: TOGGLE_OPTION.MyIssues,
                    label: this.intl.formatMessage({ id: 'issues.my_issues' }),
                  },
                  { value: TOGGLE_OPTION.All, label: this.intl.formatMessage({ id: 'all' }) },
                ]}
                selected={this.state.myIssues ? TOGGLE_OPTION.MyIssues : TOGGLE_OPTION.All}
              />
            </div>
          )}

          <FiltersHeader displayReset={this.isFiltered()} onReset={this.handleReset} />

          <Sidebar
            branchLike={branchLike}
            component={component}
            createdAfterIncludesTime={this.createdAfterIncludesTime()}
            facets={facets}
            loadSearchResultCount={this.loadSearchResultCount}
            loadingFacets={loadingFacets}
            myIssues={myIssues}
            onFacetToggle={this.handleFacetToggle}
            onFilterChange={this.handleFilterChange}
            openFacets={openFacets}
            query={query}
            referencedComponentsById={referencedComponentsById}
            referencedComponentsByKey={referencedComponentsByKey}
            referencedLanguages={referencedLanguages}
            referencedRules={referencedRules}
            referencedUsers={referencedUsers}
            showVariantsFilter={showVariantsFilter}
          />
        </nav>
      </Layout.AsideLeft>
    );
  }

  renderList() {
    const { branchLike, component, currentUser, branchLikes } = this.props;
    const { issues, loading, loadingMore, paging, query } = this.state;
    const selectedIndex = this.getSelectedIndex();
    const selectedIssue = selectedIndex !== undefined ? issues[selectedIndex] : undefined;

    if (!paging) {
      return null;
    }

    let noIssuesMessage = null;

    if (issues.length === 0 && !loading) {
      if (this.isFiltered()) {
        noIssuesMessage = <EmptySearch />;
      } else if (this.state.myIssues) {
        noIssuesMessage = <NoMyIssues />;
      } else {
        noIssuesMessage = <NoIssues />;
      }
    }

    const remediationAgentIssueActionProjectKey = this.getRemediationAgentIssueActionProjectKey();
    const branch = this.listedBranch;

    return (
      <div>
        <IssuesListTitle
          component={component}
          fixedInPullRequest={query.fixedInPullRequest}
          pullRequests={branchLikes?.filter(isPullRequest) ?? []}
        />

        {query.issueStatuses.includes(IssueStatus.InSandbox) && <IssueSandboxCallout />}

        {issues.length > 0 && (
          <IssuesList
            branch={branch}
            branchLike={branchLike}
            checked={this.state.checked}
            component={component}
            issues={issues}
            onIssueChange={this.handleIssueChange}
            onIssueCheck={currentUser.isLoggedIn ? this.handleIssueCheck : undefined}
            onIssueSelect={this.selectIssue}
            onPopupToggle={this.handlePopupToggle}
            openPopup={this.state.openPopup}
            remediationAgentProjectKey={remediationAgentIssueActionProjectKey}
            selectedIssue={selectedIssue}
          />
        )}

        {issues.length > 0 && (
          <ListFooter
            count={issues.length}
            loadMore={() => {
              this.fetchMoreIssues().catch(() => undefined);
            }}
            loading={loadingMore}
            pageSize={ISSUES_PAGE_SIZE}
            total={paging.total}
          />
        )}

        {noIssuesMessage}
      </div>
    );
  }

  renderIssueList() {
    const { branchLike, component } = this.props;
    const { checkAll, checked, issues, loading, paging, showSecurityDevPromotion, query } =
      this.state;

    const pullRequestKey = isPullRequest(branchLike) ? branchLike.key : undefined;
    const branch = this.listedBranch;

    const hasSecurityFilter =
      query.impactSoftwareQualities.includes(SoftwareQuality.Security) ||
      query.types.includes(IssueType.Vulnerability);

    const showMaxBulkItemsMessage = checkAll && paging && paging.total > MAX_PAGE_SIZE;
    const remediationAgentProjectKey = this.getRemediationAgentProjectKey();
    const bulkIssuesLimitMessage = showMaxBulkItemsMessage ? (
      <MessageCallout className="sw:mt-3" variety={MessageVariety.Info}>
        <FormattedMessage
          id="issue_bulk_change.max_issues_reached"
          values={{ max: <strong>{MAX_PAGE_SIZE}</strong> }}
        />
      </MessageCallout>
    ) : null;

    return (
      <div className="it__layout-page-main-inner" id="issues-page">
        <A11ySkipTarget anchor="issues_main" />
        <div className="sw:pb-2">
          {showSecurityDevPromotion && hasSecurityFilter && (
            <SecurityDevEditionPromoteBanner className="sw:mb-4 sw:w-full sw:box-border" isWide />
          )}
          {remediationAgentProjectKey && addons.remediationAgent && component && (
            <addons.remediationAgent.AssignToAgentDopPermissionWarning
              className="sw:mb-4 sw:w-full sw:box-border"
              component={component}
            />
          )}
          <div className="sw:flex sw:w-full sw:items-center sw:justify-between sw:box-border">
            {this.renderBulkChange()}

            <PageActions
              canSetHome={!this.props.component}
              effortTotal={this.state.effortTotal}
              paging={this.props.component?.needIssueSync ? undefined : paging}
              sortSelect={
                <IssueListSortSelect
                  knownField={this.sortFieldForRaw(query.sort)}
                  onChange={this.handleSortFieldChange}
                  rawValue={query.sort}
                />
              }
            />
          </div>
        </div>

        <IssuesFilteredResultsAnnouncement
          isFiltered={this.isFiltered()}
          loading={loading}
          total={paging?.total ?? 0}
        />

        <Spinner
          ariaLabel={getIntl().formatMessage({ id: 'issues.loading_issues' })}
          className="sw:mt-4"
          isLoading={loading}
        >
          <output>
            {remediationAgentProjectKey && addons.remediationAgent ? (
              <addons.remediationAgent.AgentIssuesLimitMessage
                allIssues={issues}
                branch={branch}
                checkedKeys={checked}
                className="sw:mt-3"
                maxBulkIssues={MAX_PAGE_SIZE}
                pullRequestKey={pullRequestKey}
                showBulkIssuesLimit={Boolean(showMaxBulkItemsMessage)}
              />
            ) : (
              bulkIssuesLimitMessage
            )}
            {!showMaxBulkItemsMessage && (
              <span className="sw:sr-only">
                <FormattedMessage
                  id="issue_bulk_change.selected"
                  values={{
                    '0': this.getCheckedIssuesCount(
                      this.state.checked,
                      this.state.checkAll,
                      this.state.paging,
                    ),
                  }}
                />
              </span>
            )}
          </output>

          {remediationAgentProjectKey && addons.remediationAgent && (
            <addons.remediationAgent.AgentUnsupportedIssuesMessage
              allIssues={issues}
              branch={branch}
              checkedKeys={checked}
              className="sw:mt-3"
              pullRequestKey={pullRequestKey}
            />
          )}

          {this.renderList()}
        </Spinner>
      </div>
    );
  }

  render() {
    const {
      openIssue,
      issues,
      selectedFlowIndex,
      selectedLocationIndex,
      loading,
      loadingMore,
      paging,
      selected,
      locationsNavigator,
    } = this.state;
    const { component, location, router } = this.props;

    if (openIssue) {
      return (
        <IssueDetails
          branch={this.listedBranch}
          closeIssue={this.closeIssue}
          component={component}
          fetchMoreIssues={this.fetchMoreIssues}
          handleIssueChange={this.handleIssueChange}
          handleOpenIssue={this.openIssue}
          issues={issues}
          loading={loading}
          loadingMore={loadingMore}
          location={location}
          locationsNavigator={locationsNavigator}
          openIssue={openIssue}
          paging={paging}
          remediationAgentProjectKey={this.getRemediationAgentIssueActionProjectKey()}
          router={router}
          selectFlow={this.selectFlow}
          selectLocation={this.selectLocation}
          selected={selected}
          selectedFlowIndex={selectedFlowIndex}
          selectedLocationIndex={selectedLocationIndex}
        />
      );
    }

    return (
      <IssuesPageTemplate
        asideLeft={this.renderFacets()}
        title={this.intl.formatMessage({ id: 'issues.page' })}
      >
        {this.renderIssueList()}
      </IssuesPageTemplate>
    );
  }
}

function WrappedApp(props: Readonly<Omit<Props, 'isStandard'>>) {
  const { formatMessage } = useIntl();

  const { data: isStandard, isLoading } = useStandardExperienceModeQuery();

  return (
    <Spinner
      ariaLabel={formatMessage({ id: 'issues.loading_issues' })}
      className="sw:m-4"
      isLoading={isLoading}
    >
      <App {...props} isStandard={isStandard} />
    </Spinner>
  );
}

export default withRouter(
  withAvailableFeatures(
    withComponentContext(
      withCurrentUserContext(
        withBranchLikes(
          withIndexationContext(
            withIndexationGuard<Props & WithIndexationContextProps>({
              Component: WrappedApp,
              showIndexationMessage: ({
                component,
                indexationContext: {
                  status: { completedCount, hasFailures, isCompleted, total },
                },
              }) =>
                (!component &&
                  (isCompleted === false || hasFailures === true || completedCount !== total)) ||
                (component?.qualifier !== ComponentQualifier.Project &&
                  component?.needIssueSync === true),
            }),
          ),
        ),
      ),
    ),
  ),
);
