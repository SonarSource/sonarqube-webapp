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

import { waitFor } from '@testing-library/react';
import { renderWithContext } from '~shared/helpers/test-utils';
import { byRole } from '~shared/helpers/testSelector';
import { ProjectsSearchInput } from '../ProjectsSearchInput';

const ui = {
  searchInput: byRole('searchbox', { name: /search\.search_for_projects/ }),
};

it('should only report searches long enough', async () => {
  const onChange = jest.fn();
  const { user } = renderWithContext(<ProjectsSearchInput onChange={onChange} />);

  await user.type(ui.searchInput.get(), 'f');
  expect(onChange).not.toHaveBeenCalled();

  await user.type(ui.searchInput.get(), 'oo');
  await waitFor(() => {
    expect(onChange).toHaveBeenLastCalledWith('foo');
  });
});

it('should clear the search', async () => {
  const onChange = jest.fn();
  const { user } = renderWithContext(<ProjectsSearchInput onChange={onChange} search="foo" />);

  expect(ui.searchInput.get()).toHaveValue('foo');

  await user.clear(ui.searchInput.get());
  await waitFor(() => {
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
