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

import { screen } from '@testing-library/react';
import { renderWithContext } from '../../../helpers/test-utils';
import { A11yProvider } from '../A11yProvider';
import { A11ySkipLinks } from '../A11ySkipLinks';
import A11ySkipTarget from '../A11ySkipTarget';

it('links to registered targets in priority order and supports keyboard focus', async () => {
  const { user } = renderWithContext(
    <A11yProvider>
      <A11ySkipLinks />

      <A11ySkipTarget anchor="content" label="Main content" weight={2} />

      <A11ySkipTarget anchor="navigation" label="Navigation" weight={1} />
    </A11yProvider>,
  );

  const navigation = screen.getByRole('link', { name: 'Navigation' });
  const content = screen.getByRole('link', { name: 'Main content' });

  expect(screen.getAllByRole('link')).toEqual([navigation, content]);
  expect(navigation).toHaveAttribute('href', '#a11y_target__navigation');
  expect(content).toHaveAttribute('href', '#a11y_target__content');

  await user.tab();

  expect(navigation).toHaveFocus();

  await user.tab();

  expect(content).toHaveFocus();
});
