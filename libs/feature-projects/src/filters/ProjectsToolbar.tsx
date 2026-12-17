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
  BadgeCounter,
  Button,
  FilterDropdown,
  FilterDropdownSelectedValues,
  IconFilter,
  Text,
  Toolbar,
} from '@sonarsource/echoes-react';
import { ReactNode } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useProjectsSearchConfig } from '~adapters/helpers/projects-search';
import { ProjectsFiltersQuery } from '../types';
import { ProjectsPerspectiveSelect } from './ProjectsPerspectiveSelect';
import { ProjectsSearchInput } from './ProjectsSearchInput';
import { ProjectsSortSelect } from './ProjectsSortSelect';
import { FilterCategoriesProps, useFilterCategories } from './useFilterCategories';
import { useFilterTags } from './useFilterTags';
import { getFilterCount } from './utils';

export interface ProjectsFiltersProps extends Omit<FilterCategoriesProps, 'isLeakView'> {
  /**
   * Renders the product-specific actions (e.g. project creation), displayed at the end of the toolbar.
   */
  actions?: ReactNode;
  defaultSort: string;
  onFilterChange: (changes: ProjectsFiltersQuery) => void;
  onPerspectiveChange: (view: string) => void;
  onReset: () => void;
  onSearchChange: (search?: string) => void;
  onSortChange: (sort: string, desc: boolean) => void;
  search?: string;
  sort: string;
  /**
   * Number of projects matching the search.
   */
  total?: number;
  view: string;
}

export function ProjectsToolbar({
  actions,
  defaultSort,
  onFilterChange,
  onPerspectiveChange,
  onReset,
  onSearchChange,
  onSortChange,
  search,
  sort,
  total,
  view,
  ...otherProps
}: Readonly<ProjectsFiltersProps>) {
  const { formatMessage } = useIntl();
  const isLeakView = view === 'leak';
  const categoriesProps = { ...otherProps, isLeakView };
  const { query } = categoriesProps;

  const { sortOptions } = useProjectsSearchConfig({ isLeakView });
  const categories = useFilterCategories(categoriesProps);
  const filterTags = useFilterTags({ ...categoriesProps, onFilterChange });

  const onItemSelect = (selectedValues: FilterDropdownSelectedValues) => {
    // The dropdown omits categories without any selection: they must still be cleared
    onFilterChange(Object.fromEntries(categories.map(({ id }) => [id, selectedValues[id] ?? []])));
  };

  return (
    <Toolbar
      datasetControls={
        <div className="sw:flex sw:items-center sw:gap-2">
          {total !== undefined && (
            <Text>
              <FormattedMessage
                id="projects.total_x"
                values={{
                  count: total,
                  highlight: (text: ReactNode) => <Text isHighlighted>{text}</Text>,
                }}
              />
            </Text>
          )}
          {actions}
        </div>
      }
      filterControls={
        <>
          <ProjectsSearchInput onChange={onSearchChange} search={search} />
          <ProjectsPerspectiveSelect onChange={onPerspectiveChange} view={view} />
          <FilterDropdown
            categories={categories}
            onClear={onReset}
            onItemSelect={onItemSelect}
            selectedValues={query as FilterDropdownSelectedValues}
          >
            <Button prefix={<IconFilter />} suffix={<BadgeCounter value={getFilterCount(query)} />}>
              {formatMessage({ id: 'projects.filters.title' })}
            </Button>
          </FilterDropdown>
        </>
      }
      filterTags={filterTags}
      onClearAll={onReset}
      sortControls={
        <ProjectsSortSelect
          defaultSort={defaultSort}
          onChange={onSortChange}
          sort={sort}
          sortOptions={sortOptions}
        />
      }
    />
  );
}
