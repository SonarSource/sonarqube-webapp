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

import { Layout } from '@sonarsource/echoes-react';
import { keyBy, omit } from 'lodash';
import * as React from 'react';
import { Helmet } from 'react-helmet-async';
import { GlobalFooter } from '~adapters/components/layout/GlobalFooter';
import { DebouncedSearchInput } from '~shared/components/DebouncedSearchInput';
import A11ySkipTarget from '~shared/components/a11y/A11ySkipTarget';
import ListFooter from '~shared/components/controls/ListFooter';
import { withRouter } from '~shared/components/hoc/withRouter';
import {
  STANDARDS,
  mapOpenFacetsToBackendFacets,
  shouldOpenSonarSourceSecurityFacet,
  shouldOpenStandardsFacet,
} from '~shared/helpers/compliance-standards-registry';
import { queryToSearchString } from '~shared/helpers/query';
import { Paging } from '~shared/types/paging';
import { Location, RawQuery, Router } from '~shared/types/router';
import {
  Rule,
  RuleActivationAdvanced,
  type RuleDetails as RuleDetailsType,
} from '~shared/types/rules';
import { searchQualityProfiles } from '~sq-server-commons/api/quality-profiles';
import { getRuleDetails, getRulesApp, searchRules } from '~sq-server-commons/api/rules';
import { getValue } from '~sq-server-commons/api/settings';
import FiltersHeader from '~sq-server-commons/components/common/FiltersHeader';
import Suggestions from '~sq-server-commons/components/embed-docs-modal/Suggestions';
import '~sq-server-commons/components/search-navigator.css';
import withCurrentUserContext from '~sq-server-commons/context/current-user/withCurrentUserContext';
import { CustomEvents } from '~sq-server-commons/helpers/constants';
import { DocLink } from '~sq-server-commons/helpers/doc-links';
import {
  isInput,
  isRadioButton,
  isShortcut,
} from '~sq-server-commons/helpers/keyboardEventHelpers';
import { KeyboardKeys } from '~sq-server-commons/helpers/keycodes';
import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { CodingRulesQuery } from '~sq-server-commons/types/coding-rules';
import { BaseProfile } from '~sq-server-commons/types/quality-profiles';
import { SettingsKey } from '~sq-server-commons/types/settings';
import { CurrentUser, isLoggedIn } from '~sq-server-commons/types/users';
import {
  Actives,
  FacetKey,
  Facets,
  OpenFacets,
  areQueriesEqual,
  getOpen,
  getSelected,
  hasRuleKey,
  parseQuery,
  serializeQuery,
  shouldRequestFacet,
} from '~sq-server-commons/utils/coding-rules-query';
import {
  mapBackendFacetKeyToFrontend,
  mapFacetToBackendName,
} from '~sq-server-commons/utils/compliance-standards';
import '../styles.css';
import BulkChange from './BulkChange';
import FacetsList from './FacetsList';
import PageActions from './PageActions';
import { RuleDetails } from './RuleDetails';
import RuleDetailsHeader from './RuleDetailsHeader';
import RuleListItem from './RuleListItem';

const PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 200;
const LIMIT_BEFORE_LOAD_MORE = 5;

interface Props {
  currentUser: CurrentUser;
  location: Location;
  router: Router;
}

interface State {
  actives?: Actives;
  canDeactivateInherited?: boolean;
  canWrite?: boolean;
  facets?: Facets;
  loading: boolean;
  loadingFacets: Record<string, boolean>;
  openFacets: OpenFacets;
  openRule?: RuleDetailsType;
  paging?: Paging;
  referencedProfiles: Record<string, BaseProfile>;
  referencedRepositories: Record<string, { key: string; language: string; name: string }>;
  rules: Rule[];
}

export class CodingRulesApp extends React.PureComponent<Props, State> {
  intl = getIntl();
  mounted = false;
  openRuleRequestId = 0;

  constructor(props: Props) {
    super(props);
    const query = parseQuery(props.location.query);
    this.state = {
      loading: true,
      loadingFacets: {},
      openFacets: {
        languages: true,
        standards: shouldOpenStandardsFacet({}, query),
        impactSoftwareQualities: true,
        severities: true,
        active_severities: true,
        impactSeverities: true,
        active_impactSeverities: true,
        types: true,
      },
      referencedProfiles: {},
      referencedRepositories: {},
      rules: [],
    };
  }

  componentDidMount() {
    this.mounted = true;
    this.attachShortcuts();
    this.fetchInitialData();
    document.addEventListener(CustomEvents.RefetchFacet, this.refetchFacetListener);
  }

  componentDidUpdate(prevProps: Props) {
    const hasFilterChanged = !areQueriesEqual(
      { ...prevProps.location.query, open: undefined },
      { ...this.props.location.query, open: undefined },
    );
    if (hasFilterChanged) {
      this.fetchFirstRules();
    }
    if (this.getSelectedRuleKey(prevProps) !== this.getSelectedRuleKey(this.props)) {
      // if user simply selected another issue
      // or if user went from the source code back to the list of issues
      this.scrollToSelectedRule();
    }
    if (prevProps.location.query.open !== this.props.location.query.open) {
      this.getOpenRule();
    }
  }

  componentWillUnmount() {
    this.mounted = false;
    this.detachShortcuts();
    document.removeEventListener(CustomEvents.RefetchFacet, this.refetchFacetListener);
  }

  // Temporal solution. The target solution is to migrate calls to react-query and invalidate them in right places.
  refetchFacetListener = (event: CustomEvent) => {
    const facet = event.detail;
    if (facet) {
      this.fetchFacet(facet);
    }
  };

  attachShortcuts = () => {
    document.addEventListener('keydown', this.handleKeyDown);
  };

  handleKeyDown = (event: KeyboardEvent) => {
    if (isInput(event) || isShortcut(event) || isRadioButton(event)) {
      return;
    }

    switch (event.key) {
      case KeyboardKeys.LeftArrow:
        event.preventDefault();
        this.closeRule();
        break;
      case KeyboardKeys.RightArrow:
        event.preventDefault();
        this.openSelectedRule();
        break;
      case KeyboardKeys.DownArrow:
        event.preventDefault();
        this.selectNextRule();
        break;
      case KeyboardKeys.UpArrow:
        event.preventDefault();
        this.selectPreviousRule();
        break;
    }
  };

  detachShortcuts = () => {
    document.removeEventListener('keydown', this.handleKeyDown);
  };

  getOpenRule = () => {
    this.openRuleRequestId += 1;
    const requestId = this.openRuleRequestId;
    const open = getOpen(this.props.location.query);

    if (!open) {
      this.setState({ openRule: undefined });
      this.stopLoading();
      return;
    }

    this.setState((state) => ({
      loading: true,
      openRule: state.openRule?.key === open ? state.openRule : undefined,
    }));

    // Ignore responses from superseded requests or for a rule the user has already left.
    const isStale = () =>
      !this.mounted ||
      requestId !== this.openRuleRequestId ||
      getOpen(this.props.location.query) !== open;

    getRuleDetails({ key: open })
      .then(({ rule }) => {
        if (!isStale()) {
          this.setState({ openRule: rule });
        }
      })
      .catch(() => {
        if (isStale()) {
          return;
        }
        this.setState({ openRule: undefined });
        this.props.router.replace(this.getListPath());
      })
      .finally(() => {
        if (!isStale()) {
          this.stopLoading();
        }
      });
  };

  getSelectedRuleKey = (props: Props) => {
    return getSelected(props.location.query);
  };

  getFacetsToFetch = () => {
    return mapOpenFacetsToBackendFacets(this.state.openFacets, shouldRequestFacet);
  };

  getFieldsToFetch = () => {
    const fields = [
      'isTemplate',
      'name',
      'lang',
      'langName',
      'severity',
      'status',
      'sysTags',
      'tags',
      'templateKey',
      'cleanCodeAttribute',
    ];
    if (parseQuery(this.props.location.query).profile) {
      fields.push('actives', 'params');
    }
    return fields;
  };

  getSearchParameters = () => {
    const apiParams = serializeQuery(parseQuery(this.props.location.query));

    return {
      f: this.getFieldsToFetch().join(),
      facets: this.getFacetsToFetch().join(),
      ps: PAGE_SIZE,
      s: 'name',
      ...apiParams,
    };
  };

  stopLoading = () => {
    if (this.mounted) {
      this.setState({ loading: false });
    }
  };

  fetchInitialData = () => {
    this.setState({ loading: true });

    Promise.all([
      getRulesApp(),
      searchQualityProfiles(),
      getValue({ key: SettingsKey.QPAdminCanDisableInheritedRules }),
    ]).then(([{ canWrite, repositories }, { profiles }, setting]) => {
      this.setState({
        canWrite,
        canDeactivateInherited: setting?.value === 'true',
        referencedProfiles: keyBy(profiles, 'key'),
        referencedRepositories: keyBy(repositories, 'key'),
      });
      this.fetchFirstRules();
      if (getOpen(this.props.location.query)) {
        this.getOpenRule();
      }
    }, this.stopLoading);
  };

  makeFetchRequest = (query?: RawQuery) =>
    searchRules({ ...this.getSearchParameters(), ...query }).then(
      ({ actives: rawActives, facets: rawFacets, rules, paging }) => {
        const actives = rawActives && parseActives(rawActives);
        const facets = rawFacets && parseFacets(rawFacets);
        return { actives, facets, paging, rules };
      },
    );

  fetchFirstRules = (query?: RawQuery) => {
    this.setState({ loading: true });
    this.makeFetchRequest(query).then(({ actives, facets, paging, rules }) => {
      if (this.mounted) {
        const openRule = getOpen(this.props.location.query);
        const selected = rules.length > 0 && !openRule ? rules[0].key : undefined;
        this.routeSelectedRulePath(selected);
        this.setState((state) => ({
          actives,
          facets: { ...state.facets, ...facets },
          loading: false,
          paging,
          rules,
        }));
      }
    }, this.stopLoading);
  };

  fetchMoreRules = () => {
    const { paging } = this.state;
    if (paging) {
      this.setState({ loading: true });
      const nextPage = paging.pageIndex + 1;
      this.makeFetchRequest({ p: nextPage, facets: undefined }).then(
        ({ actives, paging, rules }) => {
          if (this.mounted) {
            this.setState((state: State) => ({
              actives: { ...state.actives, ...actives },
              loading: false,
              paging,
              rules: [...state.rules, ...rules],
            }));
          }
        },
        this.stopLoading,
      );
    }
  };

  fetchFacet = (facet: FacetKey | FacetKey[]) => {
    const facetsToFetch = Array.isArray(facet)
      ? facet.map(mapFacetToBackendName).join(',')
      : mapFacetToBackendName(facet);

    const facetsArray = Array.isArray(facet) ? facet : [facet];

    this.makeFetchRequest({ ps: 1, facets: facetsToFetch }).then(({ facets }) => {
      if (this.mounted) {
        this.setState((state) => ({
          facets: { ...state.facets, ...facets },
          loading: false,
          loadingFacets: omit(state.loadingFacets, ...facetsArray),
        }));
      }
    }, this.stopLoading);
  };

  getSelectedIndex = ({ rules } = this.state) => {
    const selected = this.getSelectedRuleKey(this.props) || getOpen(this.props.location.query);
    const index = rules.findIndex((rule) => rule.key === selected);
    return index !== -1 ? index : undefined;
  };

  selectNextRule = () => {
    const { rules, loading, paging, openRule } = this.state;
    const selectedIndex = this.getSelectedIndex();
    if (selectedIndex !== undefined) {
      if (
        selectedIndex > rules.length - LIMIT_BEFORE_LOAD_MORE &&
        !loading &&
        paging &&
        rules.length < paging.total
      ) {
        this.fetchMoreRules();
      }
      if (rules && selectedIndex < rules.length - 1) {
        if (openRule) {
          this.openRule(rules[selectedIndex + 1].key);
        } else {
          this.routeSelectedRulePath(rules[selectedIndex + 1].key);
        }
      }
    }
  };

  handleSelectRule = (key: string) => {
    this.routeSelectedRulePath(key);
  };

  selectPreviousRule = () => {
    const { rules, openRule } = this.state;
    const selectedIndex = this.getSelectedIndex();
    if (rules && selectedIndex !== undefined && selectedIndex > 0) {
      if (openRule) {
        this.openRule(rules[selectedIndex - 1].key);
      } else {
        this.routeSelectedRulePath(rules[selectedIndex - 1].key);
      }
    }
  };

  getRulePath = (rule: string) => ({
    pathname: this.props.location.pathname,
    query: {
      ...this.props.location.query,
      selected: undefined,
      open: rule,
    },
  });

  routeSelectedRulePath = (rule?: string) => {
    if (rule) {
      this.props.router.replace({
        pathname: this.props.location.pathname,
        query: { ...this.props.location.query, selected: rule },
      });
    }
  };

  openRule = (rule: string) => {
    const path = this.getRulePath(rule);
    if (this.state.openRule) {
      this.props.router.replace(path);
    } else {
      this.props.router.push(path);
    }
  };

  openSelectedRule = () => {
    const selected = this.getSelectedRuleKey(this.props);
    if (selected) {
      this.openRule(selected);
    }
  };

  getListPath = () => ({
    pathname: this.props.location.pathname,
    query: {
      ...omit(this.props.location.query, 'open', 'rule_key'),
      selected: hasRuleKey(this.props.location.query)
        ? undefined
        : getOpen(this.props.location.query) ||
          this.state.openRule?.key ||
          this.getSelectedRuleKey(this.props),
    },
  });

  closeRule = () => {
    this.props.router.push(this.getListPath());
    this.scrollToSelectedRule();
  };

  scrollToSelectedRule = () => {
    const selected = this.getSelectedRuleKey(this.props);
    if (selected) {
      const element = document.querySelector(`[data-rule="${selected}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    }
  };

  getRuleActivation = (rule: string) => {
    const { actives } = this.state;
    const query = parseQuery(this.props.location.query);

    return actives?.[rule] && query.profile ? actives[rule][query.profile] : undefined;
  };

  getSelectedProfile = () => {
    const { referencedProfiles } = this.state;
    const query = parseQuery(this.props.location.query);

    return query.profile ? referencedProfiles[query.profile] : undefined;
  };

  handleRuleOpen = (ruleKey: string) => {
    this.props.router.push(this.getRulePath(ruleKey));
  };

  handleFilterChange = (changes: Partial<CodingRulesQuery>) => {
    this.props.router.push({
      pathname: this.props.location.pathname,
      query: serializeQuery({ ...parseQuery(this.props.location.query), ...changes }),
    });

    this.setState(({ openFacets }) => ({
      openFacets: {
        ...openFacets,
        sonarsourceSecurity: shouldOpenSonarSourceSecurityFacet(openFacets, changes),
        standards: shouldOpenStandardsFacet(openFacets, changes),
      },
    }));
  };

  handleFacetToggle = (property: string) => {
    this.setState((state) => {
      const willOpenProperty = !state.openFacets[property];
      const newState = {
        loading: state.loading,
        loadingFacets: state.loadingFacets,
        openFacets: { ...state.openFacets, [property]: willOpenProperty },
      };

      // Try to open sonarsource security "subfacet" by default if the standard facet is open
      if (willOpenProperty && property === STANDARDS) {
        newState.openFacets.sonarsourceSecurity = shouldOpenSonarSourceSecurityFacet(
          newState.openFacets,
          parseQuery(this.props.location.query),
        );
        // Force loading of sonarsource security facet data
        property = newState.openFacets.sonarsourceSecurity ? 'sonarsourceSecurity' : property;
      }

      if (shouldRequestFacet(property) && !state.facets?.[property]) {
        newState.loading = true;
        newState.loadingFacets = { ...state.loadingFacets, [property]: true };
        this.fetchFacet(property);
      }

      return newState;
    });
  };

  handleReload = () => {
    this.fetchFirstRules();
  };

  handleReset = () => {
    this.props.router.push({ pathname: this.props.location.pathname });
  };

  /** Tries to take rule by index, or takes the last one  */
  pickRuleAround = (rules: Rule[], selectedIndex: number | undefined) => {
    if (selectedIndex === undefined || rules.length === 0) {
      return undefined;
    }
    if (selectedIndex >= 0 && selectedIndex < rules.length) {
      return rules[selectedIndex].key;
    }
    return rules[rules.length - 1].key;
  };

  handleRuleDelete = (ruleKey: string) => {
    if (parseQuery(this.props.location.query).ruleKey === ruleKey) {
      this.handleReset();
    } else {
      this.setState((state) => {
        const rules = state.rules.filter((rule) => rule.key !== ruleKey);
        const selectedIndex = this.getSelectedIndex(state);
        const selected = this.pickRuleAround(rules, selectedIndex);
        this.routeSelectedRulePath(selected);
        return { rules };
      });
      this.closeRule();
    }
  };

  handleRuleActivate = (profile: string, rule: string, activation: RuleActivationAdvanced) => {
    this.setState((state: State) => {
      const { actives = {} } = state;
      if (!actives[rule]) {
        return { actives: { ...actives, [rule]: { [profile]: activation } } };
      }

      return { actives: { ...actives, [rule]: { ...actives[rule], [profile]: activation } } };
    });
  };

  handleRuleDeactivate = (profile: string, rule: string) => {
    this.setState((state) => {
      const { actives } = state;
      if (actives?.[rule]) {
        const newRule = { ...actives[rule] };
        delete newRule[profile];
        return { actives: { ...actives, [rule]: newRule } };
      }
      return null;
    });
  };

  handleSearch = (searchQuery: string) => {
    this.handleFilterChange({ searchQuery });
  };

  isFiltered = () => Object.keys(serializeQuery(parseQuery(this.props.location.query))).length > 0;

  renderBulkButton = () => {
    const { currentUser } = this.props;
    const { canWrite = false, paging, referencedProfiles } = this.state;
    const query = parseQuery(this.props.location.query);
    const canUpdate = canWrite || Object.values(referencedProfiles).some((p) => p.actions?.edit);

    if (!isLoggedIn(currentUser) || !canUpdate) {
      return <div />;
    }

    return (
      paging && (
        <BulkChange
          onSubmit={this.handleReload}
          query={query}
          referencedProfiles={referencedProfiles}
          total={paging.total}
        />
      )
    );
  };

  render() {
    const { paging, rules, openRule } = this.state;
    const query = parseQuery(this.props.location.query);
    const usingPermalink = hasRuleKey(this.props.location.query);
    const selected = this.getSelectedRuleKey(this.props);
    const openedRuleKey = getOpen(this.props.location.query);
    const activeOpenRule = openRule?.key === openedRuleKey ? openRule : undefined;

    return (
      <>
        <Suggestions suggestion={DocLink.InstanceAdminQualityProfiles} />
        {activeOpenRule ? (
          <Helmet
            defer={false}
            title={
              activeOpenRule.lang
                ? this.intl.formatMessage(
                    { id: 'coding_rule.page' },
                    { 0: activeOpenRule.lang, 1: activeOpenRule.name },
                  )
                : activeOpenRule.name
            }
            titleTemplate={this.intl.formatMessage(
              { id: 'page_title.template.with_category' },
              { page: this.intl.formatMessage({ id: 'coding_rules.page' }) },
            )}
          />
        ) : (
          <Helmet defer={false} title={this.intl.formatMessage({ id: 'coding_rules.page' })}>
            <meta content="noindex" name="robots" />
          </Helmet>
        )}
        <Layout.ContentGrid id="coding-rules-page">
          {openedRuleKey && (
            <RuleDetailsHeader
              canWrite={this.state.canWrite}
              listPath={{
                pathname: this.props.location.pathname,
                search: queryToSearchString(this.getListPath().query),
              }}
              onClose={this.closeRule}
              referencedRepositories={this.state.referencedRepositories}
              ruleKey={openedRuleKey}
            />
          )}
          {!openedRuleKey && (
            <Layout.AsideLeft>
              <A11ySkipTarget
                anchor="rules_filters"
                label={this.intl.formatMessage({ id: 'coding_rules.skip_to_filters' })}
                weight={10}
              />
              <FiltersHeader displayReset={this.isFiltered()} onReset={this.handleReset} />
              <FacetsList
                facets={this.state.facets}
                loadingFacets={this.state.loadingFacets}
                onFacetToggle={this.handleFacetToggle}
                onFilterChange={this.handleFilterChange}
                openFacets={this.state.openFacets}
                query={query}
                referencedProfiles={this.state.referencedProfiles}
                referencedRepositories={this.state.referencedRepositories}
                selectedProfile={this.getSelectedProfile()}
              />
            </Layout.AsideLeft>
          )}

          <Layout.PageGrid>
            {!openedRuleKey && (
              <Layout.PageHeader
                title={
                  <Layout.PageHeader.Title headingLevel="h1">
                    {this.intl.formatMessage({ id: 'coding_rules.page' })}
                  </Layout.PageHeader.Title>
                }
              />
            )}
            <Layout.PageContent>
              {!openedRuleKey && (
                <div>
                  <A11ySkipTarget anchor="rules_main" />

                  <div className="sw:flex sw:justify-between sw:py-4">
                    <DebouncedSearchInput
                      className="sw:min-w-abs-250 sw:max-w-abs-350 sw:mr-4"
                      id="coding-rules-search"
                      maxLength={MAX_SEARCH_LENGTH}
                      minLength={2}
                      onChange={this.handleSearch}
                      placeholderLabel={this.intl.formatMessage({ id: 'search.search_for_rules' })}
                      value={query.searchQuery ?? ''}
                    />
                    {this.renderBulkButton()}
                    {!usingPermalink && <PageActions paging={paging} />}
                  </div>
                </div>
              )}

              {openedRuleKey ? (
                <RuleDetails
                  allowCustomRules
                  canDeactivateInherited={this.state.canDeactivateInherited}
                  canWrite={this.state.canWrite}
                  onActivate={this.handleRuleActivate}
                  onDeactivate={this.handleRuleDeactivate}
                  onDelete={this.handleRuleDelete}
                  referencedProfiles={this.state.referencedProfiles}
                  ruleKey={openedRuleKey}
                  selectedProfile={this.getSelectedProfile()}
                />
              ) : (
                <>
                  <ul aria-label={this.intl.formatMessage({ id: 'list_of_rules' })}>
                    {rules.map((rule) => (
                      <RuleListItem
                        activation={this.getRuleActivation(rule.key)}
                        canDeactivateInherited={this.state.canDeactivateInherited}
                        isLoggedIn={isLoggedIn(this.props.currentUser)}
                        key={rule.key}
                        onActivate={this.handleRuleActivate}
                        onDeactivate={this.handleRuleDeactivate}
                        onOpen={this.handleRuleOpen}
                        rule={rule}
                        selectRule={this.handleSelectRule}
                        selected={rule.key === selected}
                        selectedProfile={this.getSelectedProfile()}
                      />
                    ))}
                  </ul>
                  {paging !== undefined && (
                    <ListFooter
                      className="sw:mb-4"
                      count={rules.length}
                      loadMore={this.fetchMoreRules}
                      ready={!this.state.loading}
                      total={paging.total}
                    />
                  )}
                </>
              )}
            </Layout.PageContent>

            <GlobalFooter />
          </Layout.PageGrid>
        </Layout.ContentGrid>
      </>
    );
  }
}

function parseActives(rawActives: Record<string, RuleActivationAdvanced[]>) {
  const actives: Actives = {};
  for (const [rule, activations] of Object.entries(rawActives)) {
    actives[rule] = {};
    for (const activation of activations) {
      actives[rule][activation.qProfile] = { ...activation };
    }
  }
  return actives;
}

function parseFacets(rawFacets: { property: string; values: { count: number; val: string }[] }[]) {
  const facets: Facets = {};
  for (const rawFacet of rawFacets) {
    const values: Record<string, number> = {};
    for (const rawValue of rawFacet.values) {
      values[rawValue.val] = rawValue.count;
    }
    // Map backend facet keys to frontend keys (e.g., backend compliance standard keys)
    const frontendKey = mapBackendFacetKeyToFrontend(rawFacet.property);
    facets[frontendKey as FacetKey] = values;
  }
  return facets;
}

export default withRouter(withCurrentUserContext(CodingRulesApp));
