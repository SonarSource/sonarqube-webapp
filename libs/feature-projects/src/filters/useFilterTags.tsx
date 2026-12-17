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

import { FilterTag } from '@sonarsource/echoes-react';
import { ReactNode, useCallback } from 'react';
import { CategoryId, ProjectsFiltersQuery } from '../types';
import { FilterCategoriesProps, useFilterCategories } from './useFilterCategories';

interface FilterTagsProps extends FilterCategoriesProps {
  onFilterChange: (changes: ProjectsFiltersQuery) => void;
}

export function useFilterTags({
  onFilterChange,
  ...categoriesProps
}: Readonly<FilterTagsProps>): ReactNode[] {
  const { query } = categoriesProps;

  // Tags only need the labels, which must stay available while the facets are loading
  const categories = useFilterCategories({ ...categoriesProps, isLoading: false });

  const dismissHandler = useCallback(
    (id: string, selectedValues: string[], value: string) => () => {
      onFilterChange({ [id]: selectedValues.filter((v) => v !== value) });
    },
    [onFilterChange],
  );

  return categories.flatMap(({ id, items, label }) => {
    const selectedValues = query[id as CategoryId] ?? [];

    return selectedValues.map((value) => {
      const valueLabel = items?.find((item) => item.value === value)?.label ?? value;

      return (
        <FilterTag key={`${id}-${value}`} onDismiss={dismissHandler(id, selectedValues, value)}>
          {`${label}: ${valueLabel}`}
        </FilterTag>
      );
    });
  });
}
