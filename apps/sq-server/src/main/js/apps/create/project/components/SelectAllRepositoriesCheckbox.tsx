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

import { Checkbox } from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { RepositorySelection } from '../useRepositorySelection';

interface SelectAllRepositoriesCheckboxProps {
  /** Keys of the repositories that can be selected by this checkbox. */
  selectableKeys: string[];
  selection: RepositorySelection;
}

export default function SelectAllRepositoriesCheckbox(
  props: Readonly<SelectAllRepositoriesCheckboxProps>,
) {
  const { selectableKeys, selection } = props;

  const { formatMessage } = useIntl();

  const areAllSelected =
    selectableKeys.length > 0 && selectableKeys.every((key) => selection.selected.has(key));

  return (
    <Checkbox
      checked={areAllSelected}
      isDisabled={selectableKeys.length === 0}
      label={formatMessage({ id: 'onboarding.create_project.select_all_repositories' })}
      onCheck={() => {
        if (areAllSelected) {
          selection.unselect(selectableKeys);
        } else {
          selection.select(selectableKeys);
        }
      }}
    />
  );
}
