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
import { renderComponent } from '~sq-server-commons/helpers/testReactTestingUtils';
import { FCProps } from '~sq-server-commons/types/misc';
import AlmRepoItem from '../AlmRepoItem';

it('render the component correctly when sqProjectKey is not present', () => {
  renderAlmRepoItem();
  expect(screen.getByRole('link', { name: /test1/ })).toHaveAttribute('href', '/url');
  expect(
    screen.queryByText('onboarding.create_project.repository_imported'),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'onboarding.create_project.import' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox')).toBeInTheDocument();
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  expect(screen.getByRole('checkbox')).toBeEnabled();
});

it('render the component correctly when sqProjectKey is present', () => {
  renderAlmRepoItem({ sqProjectKey: 'sqkey' });
  expect(screen.getByRole('link', { name: 'test1' })).toHaveAttribute(
    'href',
    '/project/overview?id=sqkey',
  );
  expect(screen.getByText('onboarding.create_project.repository_imported')).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'onboarding.create_project.import' }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('checkbox')).toBeInTheDocument();
  expect(screen.getByRole('checkbox')).toBeChecked();
  expect(screen.getByRole('checkbox')).toBeDisabled();
});

it('renders the title as plain text when there is no repository url', () => {
  renderAlmRepoItem({ almUrl: undefined });
  expect(screen.getByText('test1')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

function renderAlmRepoItem(
  props?: Omit<Partial<FCProps<typeof AlmRepoItem>>, 'onCheck' | 'selected'>,
) {
  return renderComponent(
    <AlmRepoItem
      almIconSrc="src"
      almKey="key"
      almUrl="url"
      onCheck={jest.fn()}
      primaryTextNode="test1"
      selected={false}
      {...props}
    />,
  );
}
