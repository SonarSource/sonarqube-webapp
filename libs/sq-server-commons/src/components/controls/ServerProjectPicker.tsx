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

import { MessageCallout, MessageVariety, Text } from '@sonarsource/echoes-react';
import { isEqual } from 'lodash';
import { useCallback, useMemo, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import {
  SelectList,
  SelectListFilter,
  SelectListSearchParams,
} from '~shared/components/controls/SelectList';
import {
  PROJECT_PICKER_PAGE_SIZE,
  useProjectsByKeysQueries,
  useSearchProjectsInfiniteQuery,
} from '../../queries/project-managements';

interface PickerProject {
  key: string;
  /** Absent when no project on the instance has this key. */
  name?: string;
}

interface Props {
  ariaLabel: string;
  onSelectedProjectKeysChange: (projectKeys: string[]) => void;
  readOnly?: boolean;
  selectedProjectKeys: string[];
}

function getProjectKey(project: PickerProject) {
  return project.key;
}

/**
 * Picks projects by key, searching and paging `api/projects/search` on the server so that any
 * project on the instance can be found, whatever their number.
 *
 * The "Selected" filter lists the keys selected when it was chosen, with their names looked up by
 * key. A key that no longer matches a project shows as is, and can still be unselected.
 */
export function ServerProjectPicker({
  ariaLabel,
  onSelectedProjectKeysChange,
  readOnly,
  selectedProjectKeys,
}: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const [searchParams, setSearchParams] = useState<SelectListSearchParams>({
    filter: SelectListFilter.All,
    query: '',
  });
  // Kept while the "Selected" filter is on, so unselecting a row does not remove it from the list.
  const [selectedViewKeys, setSelectedViewKeys] = useState<string[]>([]);
  const [selectedViewPageCount, setSelectedViewPageCount] = useState(1);
  // The last keys this picker sent or received. Other keys come from the parent, for example
  // when it cancels the edits: the "Selected" filter must then list them instead.
  const [knownKeys, setKnownKeys] = useState(selectedProjectKeys);
  if (!isEqual(knownKeys, selectedProjectKeys)) {
    setKnownKeys(selectedProjectKeys);
    setSelectedViewKeys(selectedProjectKeys);
    setSelectedViewPageCount(1);
  }
  const isSelectedView = searchParams.filter === SelectListFilter.Selected;

  const {
    data: searchResult,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isSearching,
  } = useSearchProjectsInfiniteQuery(
    { q: searchParams.query === '' ? undefined : searchParams.query },
    { enabled: !isSelectedView },
  );

  const shownSelectedViewKeys = useMemo(
    () => selectedViewKeys.slice(0, selectedViewPageCount * PROJECT_PICKER_PAGE_SIZE),
    [selectedViewKeys, selectedViewPageCount],
  );
  const {
    data: selectedProjects,
    isError: isLookupError,
    isLoading: isLookingUp,
    settledChunkCount,
  } = useProjectsByKeysQueries(shownSelectedViewKeys);

  const items = useMemo<PickerProject[]>(() => {
    if (isSelectedView) {
      const namesByKey = new Map(selectedProjects.map(({ key, name }) => [key, name]));
      return shownSelectedViewKeys
        .slice(0, settledChunkCount * PROJECT_PICKER_PAGE_SIZE)
        .map((key) => ({ key, name: namesByKey.get(key) }));
    }

    return (searchResult?.pages ?? []).flatMap(({ components }) =>
      components.map(({ key, name }) => ({ key, name })),
    );
  }, [isSelectedView, searchResult, selectedProjects, settledChunkCount, shownSelectedViewKeys]);

  const selectedKeySet = useMemo(() => new Set(selectedProjectKeys), [selectedProjectKeys]);
  const selectedItems = useMemo(
    () => items.filter(({ key }) => selectedKeySet.has(key)),
    [items, selectedKeySet],
  );

  const onSearch = useCallback(
    (params: SelectListSearchParams) => {
      if (params.filter === SelectListFilter.Selected) {
        setSelectedViewKeys(selectedProjectKeys);
        setSelectedViewPageCount(1);
      }
      setSearchParams({ filter: params.filter, query: params.query });
      return Promise.resolve();
    },
    [selectedProjectKeys],
  );

  const onSelectionChange = useCallback(
    (selected: PickerProject[]) => {
      // The list only knows the rows it shows: keep every selected key it does not show, in order,
      // so that saving never drops a project outside the loaded page.
      const shownKeys = new Set(items.map(getProjectKey));
      const checkedKeys = new Set(selected.map(getProjectKey));
      const keptKeys = selectedProjectKeys.filter(
        (key) => !shownKeys.has(key) || checkedKeys.has(key),
      );
      const addedKeys = [...checkedKeys].filter((key) => !selectedKeySet.has(key));

      const nextKeys = [...keptKeys, ...addedKeys];
      setKnownKeys(nextKeys);
      onSelectedProjectKeysChange(nextKeys);
    },
    [items, onSelectedProjectKeysChange, selectedKeySet, selectedProjectKeys],
  );

  const onLoadMore = useCallback(() => {
    if (isSelectedView) {
      setSelectedViewPageCount((count) => count + 1);
    } else if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, isSelectedView]);

  const totalItemCount = isSelectedView
    ? selectedViewKeys.length
    : searchResult?.pages[0]?.paging.total;

  return (
    <>
      {isSelectedView && isLookupError && (
        <MessageCallout className="sw:mb-4" variety={MessageVariety.Danger}>
          <FormattedMessage id="default_error_message" />
        </MessageCallout>
      )}
      <SelectList
        ariaLabel={ariaLabel}
        columns={[
          {
            key: 'project',
            label: ariaLabel,
            renderCell: (project: PickerProject) => (
              <div className="sw:ml-2">
                {project.name === undefined ? (
                  project.key
                ) : (
                  <>
                    {project.name}
                    <br />
                    <Text isSubtle>{project.key}</Text>
                  </>
                )}
              </div>
            ),
          },
        ]}
        hasUnselectedFilter={false}
        itemKey={getProjectKey}
        items={items}
        labelAll={formatMessage({ id: 'all' })}
        labelSelected={formatMessage({ id: 'selected' })}
        loading={isSelectedView ? isLookingUp : isSearching || isFetchingNextPage}
        onLoadMore={onLoadMore}
        onSearch={onSearch}
        onSelectionChange={onSelectionChange}
        readOnly={readOnly}
        selectedItems={selectedItems}
        totalItemCount={totalItemCount}
      />
    </>
  );
}
