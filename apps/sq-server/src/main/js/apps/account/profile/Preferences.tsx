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

import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Switch } from '~adapters/components/common/Switch';
import { SubHeading } from '~design-system';

import {
  getKeyboardShortcutEnabled,
  setKeyboardShortcutEnabled,
} from '~sq-server-commons/helpers/preferences';

export function Preferences() {
  const { formatMessage } = useIntl();

  const [shortcutsPreferenceValue, setShortcutsPreferenceValue] = React.useState(
    getKeyboardShortcutEnabled(),
  );

  const handleToggleKeyboardShortcut = React.useCallback(
    (value: boolean) => {
      setKeyboardShortcutEnabled(value);
      setShortcutsPreferenceValue(value);
    },
    [setShortcutsPreferenceValue],
  );

  return (
    <>
      <SubHeading as="h2">
        <FormattedMessage id="my_account.preferences" />
      </SubHeading>
      <ul>
        <li>
          <div>
            <FormattedMessage id="my_account.preferences.keyboard_shortcuts" />
          </div>
          <div className="sw:flex sw:flex-row">
            <div className="sw:max-w-3/4">
              <FormattedMessage
                id="my_account.preferences.keyboard_shortcuts.description"
                values={{
                  questionMark: (
                    <span className="markdown">
                      <code>?</code>
                    </span>
                  ),
                }}
              />
            </div>
            <Switch
              name={formatMessage({ id: 'my_account.preferences.keyboard_shortcuts' })}
              onChange={handleToggleKeyboardShortcut}
              value={shortcutsPreferenceValue}
            />
          </div>
        </li>
      </ul>
    </>
  );
}
