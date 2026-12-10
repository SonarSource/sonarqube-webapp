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

import { Spinner } from '@sonarsource/echoes-react';
import { useAlmIconSrc } from '~adapters/helpers/almIcons';
import ListFooter from '~shared/components/controls/ListFooter';
import { BitbucketRepository } from '~sq-server-commons/types/alm-integration';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import AlmRepoItem from '../components/AlmRepoItem';
import RepositoryImportFooter from '../components/RepositoryImportFooter';
import { ScrollableRepositoryBox } from '../components/ScrollableRepositoryBox';
import SelectAllRepositoriesCheckbox from '../components/SelectAllRepositoriesCheckbox';
import { useRepositorySelection } from '../useRepositorySelection';

export interface BitbucketRepositoriesProps {
  canFetchMore: boolean;
  isLoading: boolean;
  onFetchMore: () => void;
  onImportRepositories: (repositories: BitbucketRepository[]) => void;
  repositories: BitbucketRepository[];
}

export default function BitbucketRepositories(props: Readonly<BitbucketRepositoriesProps>) {
  const { canFetchMore, isLoading, onFetchMore, onImportRepositories, repositories } = props;

  const iconUrl = useAlmIconSrc(AlmKeys.BitbucketServer);

  // Repository slugs are only unique within a Bitbucket project, so the id is used as the key.
  const selectableKeys = repositories
    .filter((r) => r.sqProjectKey === undefined)
    .map((r) => String(r.id));
  const selection = useRepositorySelection(selectableKeys);

  const handleImport = () => {
    onImportRepositories(repositories.filter((r) => selection.selected.has(String(r.id))));
  };

  return (
    <Spinner isLoading={isLoading && repositories.length === 0}>
      {repositories.length > 0 && (
        <div className="sw:mb-4">
          <SelectAllRepositoriesCheckbox selectableKeys={selectableKeys} selection={selection} />
        </div>
      )}

      <ScrollableRepositoryBox>
        <ul className="sw:flex sw:flex-col">
          {repositories.map((r) => (
            <AlmRepoItem
              almIconSrc={iconUrl}
              almKey={String(r.id)}
              hasBorder={false}
              key={r.id}
              multiple
              onCheck={selection.toggle}
              primaryTextNode={<span>{r.name}</span>}
              secondaryTextNode={<span>{r.projectName}</span>}
              selected={selection.selected.has(String(r.id))}
              sqProjectKey={r.sqProjectKey}
            />
          ))}
        </ul>
      </ScrollableRepositoryBox>

      <ListFooter
        canFetchMore={canFetchMore}
        className="sw:mb-4"
        count={repositories.length}
        loadMore={onFetchMore}
      />

      <RepositoryImportFooter onImport={handleImport} selectedCount={selection.selected.size} />
    </Spinner>
  );
}
