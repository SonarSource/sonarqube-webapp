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

import { defaultMessages } from '../messages';

it('substitutes and quotes organization names without reformatting their contents', () => {
  const { createIntl } = jest.requireActual<typeof import('react-intl')>('react-intl');
  const { formatMessage } = createIntl({ locale: 'en', messages: defaultMessages });

  expect(
    formatMessage(
      { id: 'settings.authentication.github.configuration.validation.valid_one' },
      { 0: 'group synchronization', 1: "O'Neil {0} <team>" },
      { ignoreTag: true },
    ),
  ).toBe(
    "Configuration is valid for group synchronization. Organization 'O'Neil {0} <team>' will be synced.",
  );
});
