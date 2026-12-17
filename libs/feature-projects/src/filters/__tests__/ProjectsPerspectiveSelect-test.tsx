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

import { renderWithContext } from '~shared/helpers/test-utils';
import { byRole } from '~shared/helpers/testSelector';
import { ProjectsPerspectiveSelect } from '../ProjectsPerspectiveSelect';

const ui = {
  option: (name: string) => byRole('radio', { name }),
};

it('should change the perspective', async () => {
  const onChange = jest.fn();
  const { user } = renderWithContext(
    <ProjectsPerspectiveSelect onChange={onChange} view="overall" />,
  );

  expect(ui.option('projects.view.overall').get()).toBeChecked();

  await user.click(ui.option('projects.view.new_code').get());

  expect(onChange).toHaveBeenCalledWith('leak');
});
