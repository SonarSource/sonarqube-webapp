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
import { renderComponent } from '../../../helpers/testReactTestingUtils';
import { GlobalPageTemplate } from '../GlobalPageTemplate';

it('renders the title and optional titleSuffix in the page header', () => {
  renderComponent(
    <GlobalPageTemplate
      title="Architecture assertions"
      titleSuffix={<span data-testid="title-suffix">Info</span>}
    >
      <div>Page body</div>
    </GlobalPageTemplate>,
  );

  expect(screen.getByRole('heading', { level: 1, name: 'Architecture assertions' })).toBeVisible();
  expect(screen.getByTestId('title-suffix')).toBeVisible();
  expect(screen.getByText('Page body')).toBeVisible();
});

it('omits the page header when hidePageHeader is true', () => {
  renderComponent(
    <GlobalPageTemplate hidePageHeader title="Hidden title">
      <div>Page body</div>
    </GlobalPageTemplate>,
  );

  expect(screen.queryByRole('heading', { name: 'Hidden title' })).not.toBeInTheDocument();
  expect(screen.getByText('Page body')).toBeVisible();
});
