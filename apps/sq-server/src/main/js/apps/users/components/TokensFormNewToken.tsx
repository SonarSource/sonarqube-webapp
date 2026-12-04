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

import { useIntl, FormattedMessage } from 'react-intl';
import { CodeSnippet, FlagMessage } from '~design-system';
import { ClipboardIconButton } from '~shared/components/clipboard';

interface Props {
  token: { name: string; token: string };
}

export default function TokensFormNewToken({ token }: Readonly<Props>) {
  const { formatMessage } = useIntl();

  return (
    <div className="sw:mt-4">
      <FlagMessage variant="success">
        <FormattedMessage
          id="users.tokens.new_token_created"
          ignoreTag
          values={{ 0: String(token.name) }}
        />
      </FlagMessage>

      <div
        aria-label={formatMessage({ id: 'users.new_token' })}
        className="sw:flex sw:items-center sw:mt-3"
      >
        <CodeSnippet className="sw:p-1" isOneLine noCopy snippet={token.token} />

        <ClipboardIconButton className="sw:ml-4" copyValue={token.token} />
      </div>
    </div>
  );
}
