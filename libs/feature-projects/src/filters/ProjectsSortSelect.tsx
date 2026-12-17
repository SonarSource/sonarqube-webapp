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
  ButtonGroup,
  ButtonIcon,
  IconSortAscending,
  IconSortDescending,
  Select,
} from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { parseSort } from './utils';

interface ProjectsSortSelectProps {
  defaultSort: string;
  onChange: (sort: string, desc: boolean) => void;
  sort: string;
  sortOptions: string[];
}

export function ProjectsSortSelect({
  defaultSort,
  onChange,
  sort,
  sortOptions,
}: Readonly<ProjectsSortSelectProps>) {
  const { formatMessage } = useIntl();
  const { sortDesc, sortValue } = parseSort(sort);

  // The default sort is listed first
  const options = [
    ...sortOptions.filter((option) => option === defaultSort),
    ...sortOptions.filter((option) => option !== defaultSort),
  ].map((value) => ({
    label: formatMessage(
      { id: 'sort_by_x' },
      { x: formatMessage({ id: `projects.sorting.${value}` }) },
    ),
    value,
  }));

  const directionLabel = formatMessage({
    id: sortDesc ? 'projects.sort_descending' : 'projects.sort_ascending',
  });

  return (
    <ButtonGroup className="sw:ml-4">
      <Select
        ariaLabel={formatMessage({ id: 'projects.sort_by' })}
        data={options}
        hasDropdownAutoWidth
        isNotClearable
        onChange={(value) => {
          if (value !== null) {
            onChange(value, sortDesc);
          }
        }}
        value={sortValue}
        width="small"
      />
      <ButtonIcon
        Icon={sortDesc ? IconSortDescending : IconSortAscending}
        ariaLabel={directionLabel}
        onClick={() => {
          onChange(sortValue, !sortDesc);
        }}
      />
    </ButtonGroup>
  );
}
