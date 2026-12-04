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

import styled from '@emotion/styled';
import { Button, ButtonVariety, cssVar, IconWarning } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { ContentCell, TableRow } from '~design-system';
import DateFormatter from '~shared/components/intl/DateFormatter';
import DateFromNow from '~shared/components/intl/DateFromNow';
import ConfirmButton from '~sq-server-commons/components/controls/ConfirmButton';

import { useRevokeTokenMutation } from '~sq-server-commons/queries/users';
import { UserToken } from '~sq-server-commons/types/token';

export type TokenDeleteConfirmation = 'inline' | 'modal';

interface Props {
  deleteConfirmation: TokenDeleteConfirmation;
  login: string;
  token: UserToken;
}

export default function TokensFormItem(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { token, deleteConfirmation, login } = props;
  const [showConfirmation, setShowConfirmation] = React.useState(false);
  const { mutateAsync, isPending } = useRevokeTokenMutation();

  const handleRevoke = () => mutateAsync({ login, name: token.name });

  const handleClick = () => {
    if (showConfirmation) {
      handleRevoke()
        .then(() => {
          setShowConfirmation(false);
        })
        .catch(() => {
          setShowConfirmation(false);
        });
    } else {
      setShowConfirmation(true);
    }
  };

  const className = classNames('sw:mr-2', {
    'sw:text-gray-400': token.isExpired,
  });

  return (
    <TableRow>
      <ContentCell
        className={classNames('sw:flex-col sw:items-center sw:w-[256px]', className)}
        title={token.name}
      >
        <div className="sw:w-full sw:truncate">
          {token.name}

          {token.isExpired && (
            <StyledSpan tokenIsExpired>
              <div className="sw:mt-1">
                <IconWarning className="sw:mr-1" color="echoes-color-icon-warning" />

                <FormattedMessage id="my_account.tokens.expired" />
              </div>
            </StyledSpan>
          )}
        </div>
      </ContentCell>
      <ContentCell
        className={className}
        title={formatMessage({ id: ['users.tokens', token.type].join('.') })}
      >
        <FormattedMessage id={['users.tokens', token.type, 'short'].join('.')} />
      </ContentCell>
      <ContentCell className={classNames('sw:w-[128px]', className)} title={token.project?.name}>
        <div className="sw:w-full sw:truncate">{token.project?.name}</div>
      </ContentCell>
      <ContentCell className={className}>
        <DateFromNow date={token.lastConnectionDate} hourPrecision />
      </ContentCell>
      <ContentCell className={className}>
        <DateFormatter date={token.createdAt} long />
      </ContentCell>
      <ContentCell className={className}>
        {token.expirationDate ? (
          <StyledSpan tokenIsExpired={token.isExpired}>
            <DateFormatter date={token.expirationDate} long />
          </StyledSpan>
        ) : (
          '–'
        )}
      </ContentCell>
      <ContentCell>
        {token.isExpired && (
          <Button
            ariaLabel={formatMessage(
              { id: 'users.tokens.remove_label' },
              { 0: String(token.name) },
              { ignoreTag: true },
            )}
            isDisabled={isPending}
            isLoading={isPending}
            onClick={handleRevoke}
            variety={ButtonVariety.DangerOutline}
          >
            <FormattedMessage id="remove" />
          </Button>
        )}

        {!token.isExpired && deleteConfirmation === 'modal' && (
          <ConfirmButton
            confirmButtonText={formatMessage({ id: 'yes' })}
            isDestructive
            modalBody={
              <FormattedMessage
                id="users.tokens.sure_X"
                values={{ token: <strong>{token.name}</strong> }}
              />
            }
            modalHeader={formatMessage(
              { id: 'users.tokens.revoke_label' },
              { 0: String(token.name) },
              { ignoreTag: true },
            )}
            onConfirm={handleRevoke}
          >
            {({ onClick }) => (
              <Button
                ariaLabel={formatMessage(
                  { id: 'users.tokens.revoke_label' },
                  { 0: String(token.name) },
                  { ignoreTag: true },
                )}
                isDisabled={isPending}
                onClick={onClick}
                variety={ButtonVariety.DangerOutline}
              >
                <FormattedMessage id="users.tokens.revoke" />
              </Button>
            )}
          </ConfirmButton>
        )}

        {!token.isExpired && deleteConfirmation === 'inline' && (
          <Button
            ariaLabel={
              showConfirmation
                ? formatMessage({ id: 'users.tokens.sure' })
                : formatMessage(
                    { id: 'users.tokens.revoke_label' },
                    { 0: String(token.name) },
                    { ignoreTag: true },
                  )
            }
            isDisabled={isPending}
            isLoading={isPending}
            onClick={handleClick}
            variety={ButtonVariety.DangerOutline}
          >
            {showConfirmation ? (
              <FormattedMessage id="users.tokens.sure" />
            ) : (
              <FormattedMessage id="users.tokens.revoke" />
            )}
          </Button>
        )}
      </ContentCell>
    </TableRow>
  );
}

const StyledSpan = styled.span<{
  tokenIsExpired?: boolean;
}>`
  color: ${({ tokenIsExpired }) =>
    tokenIsExpired ? cssVar('color-text-warning') : cssVar('color-text-default')};
`;
