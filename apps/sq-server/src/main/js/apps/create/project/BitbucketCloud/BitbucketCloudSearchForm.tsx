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

import { Link, MessageCallout, MessageVariety, Text } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useAlmIconSrc } from '~adapters/helpers/almIcons';
import { InputSearch } from '~design-system';
import ListFooter from '~shared/components/controls/ListFooter';

import { queryToSearchString } from '~shared/helpers/query';
import { BitbucketCloudRepository } from '~sq-server-commons/types/alm-integration';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { CreateProjectModes } from '~sq-server-commons/types/create-project';
import AlmRepoItem from '../components/AlmRepoItem';
import RepositoryImportFooter from '../components/RepositoryImportFooter';
import { ScrollableRepositoryBox } from '../components/ScrollableRepositoryBox';
import SelectAllRepositoriesCheckbox from '../components/SelectAllRepositoriesCheckbox';
import { REPOSITORY_PAGE_SIZE } from '../constants';
import { useRepositorySelection } from '../useRepositorySelection';

export interface BitbucketCloudSearchFormProps {
  isLastPage: boolean;
  loadingMore: boolean;
  onImport: (repositorySlugs: string[]) => void;
  onLoadMore: () => void;
  onSearch: (searchQuery: string) => void;
  repositories?: BitbucketCloudRepository[];
  searchQuery: string;
  searching: boolean;
}

function getRepositoryUrl(workspace: string, slug: string) {
  return `https://bitbucket.org/${workspace}/${slug}`;
}

export default function BitbucketCloudSearchForm(props: BitbucketCloudSearchFormProps) {
  const { formatMessage } = useIntl();

  const { isLastPage, loadingMore, repositories = [], searching, searchQuery } = props;

  const iconUrl = useAlmIconSrc(AlmKeys.BitbucketServer);

  const selectableKeys = repositories
    .filter((r) => r.sqProjectKey === undefined)
    .map((r) => r.slug);
  const selection = useRepositorySelection(selectableKeys);

  if (repositories.length === 0 && searchQuery.length === 0 && !searching) {
    return (
      <MessageCallout variety={MessageVariety.Warning}>
        <FormattedMessage
          id="onboarding.create_project.bitbucketcloud.no_projects"
          values={{
            link: (
              <Link
                to={{
                  pathname: '/projects/create',
                  search: queryToSearchString({
                    mode: CreateProjectModes.BitbucketCloud,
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

  return (
    <div>
      <div className="sw:flex sw:items-center sw:mb-6 sw:w-abs-400">
        <InputSearch
          loading={searching}
          minLength={3}
          onChange={props.onSearch}
          placeholder={formatMessage({ id: 'onboarding.create_project.search_prompt' })}
          size="full"
          value={searchQuery}
        />
      </div>
      {repositories.length > 0 && (
        <div className="sw:mb-4">
          <SelectAllRepositoriesCheckbox selectableKeys={selectableKeys} selection={selection} />
        </div>
      )}
      {repositories.length === 0 ? (
        <div className="sw:py-6 sw:px-2">
          <Text className="sw:typo-default">
            <FormattedMessage id="no_results" />
          </Text>
        </div>
      ) : (
        <ScrollableRepositoryBox>
          <ul className="sw:flex sw:flex-col">
            {repositories.map((r) => (
              <AlmRepoItem
                almIconSrc={iconUrl}
                almKey={r.slug}
                almUrl={getRepositoryUrl(r.workspace, r.slug)}
                almUrlText={formatMessage({ id: 'onboarding.create_project.bitbucketcloud.link' })}
                hasBorder={false}
                key={r.uuid}
                multiple
                onCheck={selection.toggle}
                primaryTextNode={<span title={r.name}>{r.name}</span>}
                secondaryTextNode={<span title={r.projectKey}>{r.projectKey}</span>}
                selected={selection.selected.has(r.slug)}
                sqProjectKey={r.sqProjectKey}
              />
            ))}
          </ul>
        </ScrollableRepositoryBox>
      )}
      <ListFooter
        className="sw:mb-4"
        count={repositories.length}
        loadMore={props.onLoadMore}
        loading={loadingMore}
        pageSize={REPOSITORY_PAGE_SIZE}
        // we don't know the total, so only provide when we've reached the last page
        total={isLastPage ? repositories.length : undefined}
      />

      <RepositoryImportFooter
        onImport={() => {
          props.onImport(Array.from(selection.selected));
        }}
        selectedCount={selection.selected.size}
      />
    </div>
  );
}
