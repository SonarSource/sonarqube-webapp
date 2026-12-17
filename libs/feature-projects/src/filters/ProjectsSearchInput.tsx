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

import { SearchInput, Tooltip } from '@sonarsource/echoes-react';
import { useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useDebouncedSearchInput } from '~shared/helpers/useDebouncedSearchInput';
import { MIN_SEARCH_QUERY_LENGTH } from './constants';

interface ProjectsSearchInputProps {
  onChange: (search?: string) => void;
  search?: string;
}

export function ProjectsSearchInput({ onChange, search }: Readonly<ProjectsSearchInputProps>) {
  const { formatMessage } = useIntl();

  const handleChange = useCallback(
    (value: string) => {
      onChange(value === '' ? undefined : value);
    },
    [onChange],
  );

  const [inputValue, handleSearch] = useDebouncedSearchInput({
    minLength: MIN_SEARCH_QUERY_LENGTH,
    onChange: handleChange,
    value: search,
  });

  return (
    <Tooltip content={formatMessage({ id: 'projects.search' })}>
      <SearchInput
        ariaLabel={formatMessage({ id: 'search.search_for_projects' })}
        className="sw:min-w-abs-150 sw:max-w-abs-350"
        minLength={MIN_SEARCH_QUERY_LENGTH}
        onChange={handleSearch}
        placeholderLabel={formatMessage({ id: 'search.search_for_projects' })}
        value={inputValue}
        width="full"
      />
    </Tooltip>
  );
}
