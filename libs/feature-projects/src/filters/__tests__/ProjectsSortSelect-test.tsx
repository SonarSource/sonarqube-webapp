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

import { ComponentProps } from 'react';
import { MetricKey } from '~shared/types/metrics';
import { renderWithContext } from '~shared/helpers/test-utils';
import { byRole } from '~shared/helpers/testSelector';
import { ProjectsSortSelect } from '../ProjectsSortSelect';

const ui = {
  select: byRole('combobox', { name: 'projects.sort_by' }),
  options: byRole('option'),
  option: (sort: string) => byRole('option', { name: new RegExp(`projects\\.sorting\\.${sort}$`) }),
  ascendingButton: byRole('button', { name: 'projects.sort_ascending' }),
  descendingButton: byRole('button', { name: 'projects.sort_descending' }),
};

it('should list the default sort first', async () => {
  const { user } = renderSortSelect({ defaultSort: 'analysis_date' });

  await user.click(ui.select.get());

  const options = ui.options.getAll();
  expect(options).toHaveLength(3);
  expect(options[0]).toHaveTextContent('projects.sorting.analysis_date');
  expect(options[1]).toHaveTextContent('projects.sorting.name');
  expect(options[2]).toHaveTextContent('projects.sorting.coverage');
});

it('should keep the direction when changing the sort', async () => {
  const onChange = jest.fn();
  const { user } = renderSortSelect({ onChange, sort: '-name' });

  expect(ui.select.get()).toHaveValue('sort_by_x.projects.sorting.name');

  await user.click(ui.select.get());
  await user.click(ui.option(MetricKey.coverage).get());

  expect(onChange).toHaveBeenCalledWith(MetricKey.coverage, true);
});

it('should toggle the direction', async () => {
  const onChange = jest.fn();
  const { user } = renderSortSelect({ onChange });

  await user.click(ui.ascendingButton.get());

  expect(onChange).toHaveBeenCalledWith('name', true);
});

it('should toggle back to ascending', async () => {
  const onChange = jest.fn();
  const { user } = renderSortSelect({ onChange, sort: '-name' });

  await user.click(ui.descendingButton.get());

  expect(onChange).toHaveBeenCalledWith('name', false);
});

function renderSortSelect(overrides: Partial<ComponentProps<typeof ProjectsSortSelect>> = {}) {
  return renderWithContext(
    <ProjectsSortSelect
      defaultSort="name"
      onChange={jest.fn()}
      sort="name"
      sortOptions={['name', 'analysis_date', MetricKey.coverage]}
      {...overrides}
    />,
  );
}
