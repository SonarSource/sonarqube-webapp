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

import {
  Button,
  Form,
  FormFieldWidth,
  MessageCallout,
  MessageVariety,
  ModalForm,
  TextInput,
} from '@sonarsource/echoes-react';
import { debounce } from 'lodash';
import * as React from 'react';
import { EmailChangeHandlerParams } from '~sq-server-commons/components/common/EmailInput';
import UserPasswordInput, {
  PasswordChangeHandlerParams,
} from '~sq-server-commons/components/common/UserPasswordInput';

import {
  usePostUserMutation,
  useUpdateUserMutation,
  useUsersQueries,
} from '~sq-server-commons/queries/users';
import { RestUserDetailed } from '~sq-server-commons/types/users';
import { DEBOUNCE_DELAY } from '../../background-tasks/constants';
import UserScmAccountInput from './UserScmAccountInput';

import { FormattedMessage, useIntl } from 'react-intl';

export interface Props {
  children: React.ReactNode;
  isInstanceManaged: boolean;
  onClose?: () => void;
  user?: RestUserDetailed;
}

const MINIMUM_LOGIN_LENGTH = 3;
const MAXIMUM_LOGIN_LENGTH = 255;
const MINIMUM_NAME_LENGTH = 1;
const MAXIMUM_NAME_LENGTH = 200;

export default function UserForm(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { children, user, isInstanceManaged, onClose } = props;
  const isCreateUserForm = !user;
  const [email, setEmail] = React.useState<EmailChangeHandlerParams>({
    value: user?.email ?? '',
    isValid: true,
  });
  const [login, setLogin] = React.useState<string>(user?.login ?? '');
  const [invalidMessage, setInvalidMessage] = React.useState<string>('');
  const [name, setName] = React.useState<string | undefined>(user?.name);
  const [password, setPassword] = React.useState<PasswordChangeHandlerParams>({
    value: '',
    isValid: false,
  });
  const [scmAccounts, setScmAccounts] = React.useState<string[]>(user?.scmAccounts ?? []);
  const [formKey, setFormKey] = React.useState<number>(0);

  const { mutate: createUser, isPending: isLoadingCreate } = usePostUserMutation();
  const { mutate: updateUser, isPending: isLoadingUserUpdate } = useUpdateUserMutation();

  const { data: usersList } = useUsersQueries(
    {
      q: login,
    },
    Boolean(login !== '' && isCreateUserForm),
  );

  const isLoginTooShort = login.length < MINIMUM_LOGIN_LENGTH && login !== '';
  const doesLoginHaveValidCharacter = login !== '' ? /^[a-zA-Z0-9._@-]+$/.test(login) : true;
  const doesLoginStartWithLetterOrNumber = login !== '' ? /^\w.*/.test(login) : true;
  const fieldsdMissing = user ? false : name === '' || login === '' || !password.isValid;
  const isEmailInvalid =
    (user && !user.local) || isInstanceManaged || email.value === '' ? false : !email.isValid;

  const handleReset = () => {
    setEmail({ value: user?.email ?? '', isValid: true });
    setLogin(user?.login ?? '');
    setInvalidMessage('');
    setName(user?.name);
    setPassword({ value: '', isValid: false });
    setScmAccounts(user?.scmAccounts ?? []);
    setFormKey((prev) => prev + 1);
  };

  const handleCreateUser = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    createUser(
      {
        email: email.value !== '' ? email.value : undefined,
        login,
        name: name ?? '',
        password: password.value,
        scmAccounts,
      },
      {
        onSuccess: () => {
          handleReset();
          onClose?.();
        },
      },
    );
  };

  const handleUpdateUser = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { user } = props;

    updateUser(
      {
        id: user?.id!,
        data:
          isInstanceManaged || !user?.local
            ? { scmAccounts }
            : {
                email: email.value !== '' ? email.value : null,
                name,
                scmAccounts,
              },
      },
      { onSuccess: onClose },
    );
  };

  const handleAddScmAccount = () => {
    setScmAccounts((scmAccounts) => scmAccounts.concat(''));
  };

  const handleUpdateScmAccount = (idx: number, scmAccount: string) => {
    setScmAccounts((scmAccounts) => {
      const newScmAccounts = scmAccounts.slice();
      newScmAccounts[idx] = scmAccount;
      return newScmAccounts;
    });
  };

  const handleRemoveScmAccount = (idx: number) => {
    setScmAccounts((scmAccounts) => scmAccounts.slice(0, idx).concat(scmAccounts.slice(idx + 1)));
  };

  const changeHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    setLogin(event.target.value);
  };

  const debouncedChangeHandler = React.useMemo(() => debounce(changeHandler, DEBOUNCE_DELAY), []);

  React.useEffect(() => {
    const users =
      isCreateUserForm && usersList !== undefined
        ? usersList.pages.flatMap((page) => page.users)
        : [];
    const isLoginAlreadyUsed = users.some((u) => u.login === login);

    if (login !== '') {
      let invalidMessage = '';
      if (!doesLoginHaveValidCharacter) {
        invalidMessage = formatMessage({ id: 'users.login_invalid_characters' });
      } else if (isLoginAlreadyUsed) {
        invalidMessage = formatMessage({ id: 'users.login_already_used' });
      } else if (!doesLoginStartWithLetterOrNumber) {
        invalidMessage = formatMessage({ id: 'users.login_start_with_letter_or_number' });
      } else if (isLoginTooShort) {
        invalidMessage = formatMessage(
          { id: 'users.minimum_x_characters' },
          { 0: String(MINIMUM_LOGIN_LENGTH) },
          { ignoreTag: true },
        );
      }

      setInvalidMessage(invalidMessage);
    }
  }, [
    doesLoginHaveValidCharacter,
    doesLoginStartWithLetterOrNumber,
    isCreateUserForm,
    isLoginTooShort,
    login,
    usersList,
    formatMessage,
  ]);

  const validationName = () => {
    if (name !== undefined) {
      return name.trim() === '' ? 'invalid' : 'valid';
    }
    return undefined;
  };

  return (
    <ModalForm
      content={
        <>
          <Form.Section>
            {user && !user.local && (
              <MessageCallout className="sw:mb-4" variety={MessageVariety.Warning}>
                <FormattedMessage id="users.cannot_update_delegated_user" />
              </MessageCallout>
            )}

            {isCreateUserForm && (
              <TextInput
                autoComplete="off"
                autoFocus
                id="create-user-login"
                isRequired={!isInstanceManaged}
                key={`login-${formKey}`}
                label={formatMessage({ id: 'login' })}
                maxLength={MAXIMUM_LOGIN_LENGTH}
                messageInvalid={invalidMessage ?? ''}
                minLength={MINIMUM_LOGIN_LENGTH}
                name="login"
                onChange={debouncedChangeHandler}
                type="text"
                validation={invalidMessage ? 'invalid' : undefined}
                width={FormFieldWidth.Full}
              />
            )}

            {isCreateUserForm && (
              <UserPasswordInput
                onChange={(password) => {
                  setPassword(password);
                }}
                size={FormFieldWidth.Full}
                value={password.value}
              />
            )}

            <TextInput
              autoComplete="off"
              autoFocus={!!user}
              id="create-user-name"
              isDisabled={(user && !user.local) || isInstanceManaged}
              isRequired={!isInstanceManaged}
              label={formatMessage({ id: 'name' })}
              maxLength={MAXIMUM_NAME_LENGTH}
              messageInvalid={formatMessage(
                { id: 'users.minimum_x_characters' },
                { 0: String(MINIMUM_NAME_LENGTH) },
                { ignoreTag: true },
              )}
              name="name"
              onChange={(e) => {
                setName(e.currentTarget.value);
              }}
              type="text"
              validation={validationName()}
              value={name ?? ''}
              width={FormFieldWidth.Full}
            />
            <TextInput
              id="create-user-email"
              isDisabled={(user && !user.local) || isInstanceManaged}
              label={formatMessage({ id: 'users.email' })}
              messageInvalid={formatMessage({ id: 'users.email.invalid' })}
              onChange={(e) => {
                setEmail({ value: e.target.value, isValid: e.target.validity.valid });
              }}
              type="email"
              validation={!email.isValid ? 'invalid' : undefined}
              value={email.value}
            />
          </Form.Section>
          <Form.Section
            description={formatMessage({ id: 'user.login_or_email_used_as_scm_account' })}
            title={formatMessage({ id: 'my_profile.scm_accounts' })}
          >
            {scmAccounts.map((scm, idx) => (
              <UserScmAccountInput
                idx={idx}
                key={'my_profile.scm_accounts_' + idx}
                onChange={handleUpdateScmAccount}
                onRemove={handleRemoveScmAccount}
                scmAccount={scm}
              />
            ))}

            <div>
              <Button className="it__scm-account-add" onClick={handleAddScmAccount}>
                <FormattedMessage id="add_verb" />
              </Button>
            </div>
          </Form.Section>
        </>
      }
      isSubmitDisabled={
        isLoadingCreate ||
        isLoadingUserUpdate ||
        fieldsdMissing ||
        isEmailInvalid ||
        Boolean(invalidMessage)
      }
      onReset={handleReset}
      onSubmit={user ? handleUpdateUser : handleCreateUser}
      secondaryButtonLabel={formatMessage({ id: 'cancel' })}
      submitButtonLabel={
        user ? formatMessage({ id: 'update_verb' }) : formatMessage({ id: 'create' })
      }
      title={
        user
          ? formatMessage({ id: 'users.update_user' })
          : formatMessage({ id: 'users.create_user' })
      }
    >
      {children}
    </ModalForm>
  );
}
