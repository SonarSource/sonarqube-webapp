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

import { createIntl, RawIntlProvider } from 'react-intl';
import { byText } from '~shared/helpers/testSelector';
import { render } from '~shared/helpers/test-utils';
import { checkPersonalAccessTokenIsValid } from '~sq-server-commons/api/alm-integrations';
import { usePersonalAccessToken } from '../usePersonalAccessToken';

jest.unmock('react-intl');
jest.mock('~sq-server-commons/api/alm-integrations');

it('updates the expired token message without rechecking the token when the locale changes', async () => {
  jest
    .mocked(checkPersonalAccessTokenIsValid)
    .mockResolvedValue({ status: false, error: 'Expired' });
  const almSetting = { key: 'conf' };
  const onTokenCreated = jest.fn();

  function TokenStatus() {
    const { validationErrorMessage } = usePersonalAccessToken(almSetting, false, onTokenCreated);
    return <p>{validationErrorMessage}</p>;
  }

  function tokenStatus(locale: string, message: string) {
    const intl = createIntl({
      locale,
      messages: { 'onboarding.create_project.pat.expired.info_message': message },
    });
    return (
      <RawIntlProvider value={intl}>
        <TokenStatus />
      </RawIntlProvider>
    );
  }

  const { rerender } = render(tokenStatus('en', 'Token expired'));
  expect(await byText('Token expired').find()).toBeInTheDocument();

  rerender(tokenStatus('fr', 'Jeton expiré'));

  expect(byText('Jeton expiré').get()).toBeInTheDocument();
  expect(checkPersonalAccessTokenIsValid).toHaveBeenCalledTimes(1);
  expect(onTokenCreated).not.toHaveBeenCalled();
});
