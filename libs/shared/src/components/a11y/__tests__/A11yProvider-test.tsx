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

import { Button } from '@sonarsource/echoes-react';
import { screen } from '@testing-library/react';
import { ComponentProps } from 'react';
import { render } from '../../../helpers/test-utils';
import { A11yContext } from '../A11yContext';
import { A11yProvider } from '../A11yProvider';

const link1 = { key: 'link1', label: 'Link 1', weight: 0 };
const link2 = { key: 'link2', label: 'Link 2', weight: -10 };
const link3 = { key: 'link3', label: 'Link 3', weight: 0 };

it('should allow to register new skip links', async () => {
  const { user } = setupWithProps();

  expect(screen.queryAllByText('link').length).toEqual(0);

  await user.click(screen.getByRole('button', { name: 'Add1' }));

  expect(screen.getByText('Link 1')).toBeVisible();
  expect(screen.getAllByRole('link').length).toEqual(1);

  await user.click(screen.getByRole('button', { name: 'Add2' }));

  expect(screen.getByText('Link 2')).toBeVisible();
  expect(screen.getAllByRole('link').length).toEqual(2);
});

it('should allow to unregister skip links', async () => {
  const { user } = setupWithProps();

  await user.click(screen.getByRole('button', { name: 'Add1' }));
  await user.click(screen.getByRole('button', { name: 'Add2' }));
  await user.click(screen.getByRole('button', { name: 'Add3' }));

  expect(screen.getAllByRole('link').length).toEqual(3);

  await user.click(screen.getByRole('button', { name: 'Remove2' }));
  await user.click(screen.getByRole('button', { name: 'Remove3' }));

  expect(screen.getAllByRole('link').length).toEqual(1);
});

function setupWithProps(props?: Partial<ComponentProps<typeof A11yProvider>>) {
  return render(
    <A11yProvider {...props}>
      <A11yContext.Consumer>
        {({ addA11ySkipLink, links, removeA11ySkipLink }) => (
          <>
            {links.map((link) => (
              <a className="a11y-skip-link" href={`#a11y_target__${link.key}`} key={link.key}>
                {link.label}
              </a>
            ))}

            <Button
              onClick={() => {
                addA11ySkipLink(link1);
              }}
            >
              Add1
            </Button>

            <Button
              onClick={() => {
                addA11ySkipLink(link2);
              }}
            >
              Add2
            </Button>

            <Button
              onClick={() => {
                addA11ySkipLink(link3);
              }}
            >
              Add3
            </Button>

            <Button
              onClick={() => {
                removeA11ySkipLink(link1);
              }}
            >
              Remove1
            </Button>

            <Button
              onClick={() => {
                removeA11ySkipLink(link2);
              }}
            >
              Remove2
            </Button>

            <Button
              onClick={() => {
                removeA11ySkipLink(link3);
              }}
            >
              Remove3
            </Button>
          </>
        )}
      </A11yContext.Consumer>
    </A11yProvider>,
  );
}
