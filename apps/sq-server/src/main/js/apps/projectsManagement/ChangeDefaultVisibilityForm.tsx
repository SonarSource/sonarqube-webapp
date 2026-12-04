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

import { Button, ButtonVariety, RadioButtonGroup } from '@sonarsource/echoes-react';
import React, { useState } from 'react';
import { FlagMessage, Modal } from '~design-system';
import { Visibility } from '~shared/types/component';

import { useGithubProvisioningEnabledQuery } from '~sq-server-commons/queries/identity-provider/github';
import { useGitLabProvisioningEnabledQuery } from '~sq-server-commons/queries/identity-provider/gitlab';
import { FormattedMessage, useIntl } from 'react-intl';

export interface Props {
  defaultVisibility: Visibility;
  onClose: () => void;
  onConfirm: (visibility: Visibility) => void;
}

const FORM_ID = 'change-default-visibility-form';

export default function ChangeDefaultVisibilityForm(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const [visibility, setVisibility] = useState(props.defaultVisibility);
  const { data: githubProvisioningEnabled } = useGithubProvisioningEnabledQuery();
  const { data: gitlabProvisioningEnabled } = useGitLabProvisioningEnabledQuery();

  let changeVisibilityTranslationKey = 'settings.projects.change_visibility_form.warning';
  if (githubProvisioningEnabled) {
    changeVisibilityTranslationKey += '.github';
  } else if (gitlabProvisioningEnabled) {
    changeVisibilityTranslationKey += '.gitlab';
  }

  const handleConfirmClick = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.onConfirm(visibility);
    props.onClose();
  };

  const handleVisibilityChange = (visibility: Visibility) => {
    setVisibility(visibility);
  };

  const header = formatMessage({ id: 'settings.projects.change_visibility_form.header' });

  const body = (
    <form id={FORM_ID} onSubmit={handleConfirmClick}>
      <RadioButtonGroup
        ariaLabel={header}
        id="settings-projects-visibility-radio"
        onChange={handleVisibilityChange}
        options={Object.values(Visibility).map((visibilityValue) => ({
          label: formatMessage({ id: ['visibility', visibilityValue].join('.') }),
          helpText: formatMessage({
            id: ['visibility', visibilityValue, 'description.short'].join('.'),
          }),
          value: visibilityValue,
        }))}
        value={visibility}
      />

      <FlagMessage variant="warning">
        <FormattedMessage id={changeVisibilityTranslationKey} />
      </FlagMessage>
    </form>
  );

  return (
    <Modal
      body={body}
      headerTitle={header}
      isOverflowVisible
      isScrollable={false}
      onClose={props.onClose}
      primaryButton={
        <Button form={FORM_ID} hasAutoFocus type="submit" variety={ButtonVariety.Primary}>
          <FormattedMessage id="settings.projects.change_visibility_form.submit" />
        </Button>
      }
      secondaryButtonLabel={formatMessage({ id: 'cancel' })}
    />
  );
}
