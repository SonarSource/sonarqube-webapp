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

import { useIntl } from 'react-intl';
import { Spinner } from '@sonarsource/echoes-react';
import { isStringDefined } from '~shared/helpers/types';

import { AlmKeys, AlmSettingsInstance } from '~sq-server-commons/types/alm-settings';
import { PersonalAccessTokenFields } from '../components/PersonalAccessTokenFields';
import PersonalAccessTokenForm from '../components/PersonalAccessTokenForm';
import { usePersonalAccessToken } from '../usePersonalAccessToken';

export interface AzurePersonalAccessTokenFormProps {
  almSetting: AlmSettingsInstance;
  onPersonalAccessTokenCreate: () => void;
  resetPat: boolean;
}

export default function AzurePersonalAccessTokenForm({
  almSetting,
  resetPat,
  onPersonalAccessTokenCreate,
}: AzurePersonalAccessTokenFormProps) {
  const { formatMessage } = useIntl();

  const {
    checkingPat,
    firstConnection,
    handlePasswordChange,
    handleSubmit,
    isCurrentPatInvalid,
    password,
    submitting,
    touched,
    validationErrorMessage,
    validationFailed,
  } = usePersonalAccessToken(almSetting, resetPat, onPersonalAccessTokenCreate);

  if (checkingPat) {
    return <Spinner className="sw:ml-2" isLoading />;
  }

  const isInvalid = (validationFailed && !touched) || (touched && !isStringDefined(password));
  let errorMessage;
  if (!isStringDefined(password)) {
    errorMessage = formatMessage({ id: 'onboarding.create_project.pat_form.pat_required' });
  } else if (isInvalid) {
    errorMessage =
      validationErrorMessage ??
      formatMessage({ id: 'onboarding.create_project.pat_incorrect.azure' });
  }

  return (
    <PersonalAccessTokenForm
      almKey={AlmKeys.Azure}
      className="sw:mt-3 sw:w-[50%]"
      errorMessage={errorMessage}
      firstConnection={firstConnection}
      handleSubmit={handleSubmit}
      isCurrentPatInvalid={isCurrentPatInvalid}
      isInvalid={isInvalid}
      submitButtonDisabled={isInvalid || submitting || !touched}
      submitting={submitting}
      touched={touched}
    >
      <PersonalAccessTokenFields
        almKey={AlmKeys.Azure}
        almSetting={almSetting}
        isInvalid={isInvalid}
        onPasswordChange={handlePasswordChange}
        password={password}
      />
    </PersonalAccessTokenForm>
  );
}
