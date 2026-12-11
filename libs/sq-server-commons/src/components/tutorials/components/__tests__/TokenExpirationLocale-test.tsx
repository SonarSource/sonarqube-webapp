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
import userEvent from '@testing-library/user-event';
import UserTokensMock from '../../../../api/mocks/UserTokensMock';
import { getIntl } from '../../../../helpers/l10nBundle';
import { mockComponent } from '../../../../helpers/mocks/component';
import { mockLoggedInUser } from '../../../../helpers/testMocks';
import { renderComponent } from '../../../../helpers/testReactTestingUtils';
import { defaultMessages } from '../../../../l10n/messages';
import EditTokenModal from '../EditTokenModal';

jest.mock('~sq-server-commons/helpers/l10nBundle', () => ({
  ...jest.requireActual<typeof import('../../../../helpers/l10nBundle')>(
    '~sq-server-commons/helpers/l10nBundle',
  ),
  getIntl: jest.fn(),
}));
jest.mock('../../../../api/settings', () => ({
  getAllValues: jest.fn().mockResolvedValue([]),
}));
it('reads current expiration labels when a token modal opens after a locale change', async () => {
  const { createIntl } = jest.requireActual<typeof import('react-intl')>('react-intl');
  const tokenMock = new UserTokensMock();
  const user = userEvent.setup();
  const renderModal = () =>
    renderComponent(
      <EditTokenModal
        component={mockComponent({ name: 'Foo' })}
        currentUser={mockLoggedInUser()}
      />,
    );
  try {
    jest.mocked(getIntl).mockReturnValue(
      createIntl({
        locale: 'en',
        messages: { ...defaultMessages, 'users.tokens.expiration.30': 'One month' },
      }),
    );
    const first = renderModal();
    await user.click(
      screen.getByRole('button', {
        name: 'onboarding.token.generate.long',
      }),
    );
    expect(await screen.findByText('One month')).toBeInTheDocument();
    first.unmount();

    jest.mocked(getIntl).mockReturnValue(
      createIntl({
        locale: 'fr',
        messages: { ...defaultMessages, 'users.tokens.expiration.30': 'Un mois' },
      }),
    );
    renderModal();
    await user.click(
      screen.getByRole('button', {
        name: 'onboarding.token.generate.long',
      }),
    );
    expect(await screen.findByText('Un mois')).toBeInTheDocument();
    expect(screen.queryByText('One month')).not.toBeInTheDocument();
  } finally {
    tokenMock.reset();
  }
});
