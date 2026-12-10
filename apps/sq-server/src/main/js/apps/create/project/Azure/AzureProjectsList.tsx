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

import { Link, MessageCallout, MessageVariety } from '@sonarsource/echoes-react';
import { uniqBy } from 'lodash';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import ListFooter from '~shared/components/controls/ListFooter';
import { queryToSearchString } from '~shared/helpers/query';
import { AzureProject, AzureRepository } from '~sq-server-commons/types/alm-integration';
import { CreateProjectModes } from '~sq-server-commons/types/create-project';
import RepositoryImportFooter from '../components/RepositoryImportFooter';
import { useRepositorySelection } from '../useRepositorySelection';
import AzureProjectAccordion from './AzureProjectAccordion';
import { getAzureRepositoryKey } from './utils';

export interface AzureProjectsListProps {
  loadingRepositories: Record<string, boolean>;
  onImportRepositories: (repositories: AzureRepository[]) => void;
  onOpenProject: (key: string) => void;
  projects?: AzureProject[];
  repositories?: Record<string, AzureRepository[]>;
  searchQuery?: string;
  searchResults?: AzureRepository[];
}

const PAGE_SIZE = 10;

export default function AzureProjectsList(props: AzureProjectsListProps) {
  const { formatMessage } = useIntl();

  const { loadingRepositories, projects = [], repositories, searchResults, searchQuery } = props;

  const [page, setPage] = React.useState(1);

  let filteredProjects: AzureProject[];
  if (searchResults !== undefined) {
    filteredProjects = uniqBy(
      searchResults.map((r) => {
        return (
          projects.find((p) => p.name === r.projectName) || {
            name: r.projectName,
            description: formatMessage(
              { id: 'onboarding.create_project.azure.search_results_for_project_X' },
              { 0: String(r.projectName) },
              { ignoreTag: true },
            ),
          }
        );
      }),
      'name',
    );
  } else {
    filteredProjects = projects;
  }

  const displayedProjects = filteredProjects.slice(0, page * PAGE_SIZE);

  const getProjectRepositories = (projectName: string) =>
    searchResults
      ? searchResults.filter((s) => s.projectName === projectName)
      : repositories?.[projectName];

  const displayedRepositories = displayedProjects.flatMap(
    (p) => getProjectRepositories(p.name) ?? [],
  );
  const selection = useRepositorySelection(
    displayedRepositories.filter((r) => r.sqProjectKey === undefined).map(getAzureRepositoryKey),
  );

  if (searchResults?.length === 0) {
    return (
      <MessageCallout variety={MessageVariety.Warning}>
        <FormattedMessage id="onboarding.create_project.azure.no_results" />
      </MessageCallout>
    );
  }

  if (projects.length === 0) {
    return (
      <MessageCallout variety={MessageVariety.Warning}>
        <FormattedMessage
          id="onboarding.create_project.azure.no_projects"
          values={{
            link: (
              <Link
                to={{
                  pathname: '/projects/create',
                  search: queryToSearchString({
                    mode: CreateProjectModes.AzureDevOps,
                    resetPat: 1,
                  }),
                }}
              >
                <FormattedMessage id="onboarding.create_project.update_your_token" />
              </Link>
            ),
          }}
        />
      </MessageCallout>
    );
  }

  // Add a suffix to the key to force react to not reuse AzureProjectAccordions between
  // search results and project exploration
  const keySuffix = searchResults ? ' - result' : '';

  return (
    <div>
      <div className="sw:flex sw:flex-col sw:gap-6">
        {displayedProjects.map((p, i) => (
          <AzureProjectAccordion
            key={`${p.name}${keySuffix}`}
            loading={Boolean(loadingRepositories[p.name])}
            onOpen={props.onOpenProject}
            project={p}
            repositories={getProjectRepositories(p.name)}
            searchQuery={searchQuery}
            selection={selection}
            startsOpen={searchResults !== undefined || i === 0}
          />
        ))}
      </div>

      <ListFooter
        className="sw:mb-4"
        count={displayedProjects.length}
        loadMore={() => {
          setPage((p) => p + 1);
        }}
        total={filteredProjects.length}
      />

      <RepositoryImportFooter
        onImport={() => {
          props.onImportRepositories(
            displayedRepositories.filter((r) => selection.selected.has(getAzureRepositoryKey(r))),
          );
        }}
        selectedCount={selection.selected.size}
      />
    </div>
  );
}
