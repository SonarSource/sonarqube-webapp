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

import { Link } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { DocLink } from '~sq-server-commons/helpers/doc-links';
import { useDocUrl } from '~sq-server-commons/helpers/docs';

import { AzureBindingDefinition } from '~sq-server-commons/types/alm-settings';
import { AlmBindingDefinitionFormField } from './AlmBindingDefinitionFormField';

export interface AzureFormProps {
  formData: AzureBindingDefinition;
  onFieldChange: (fieldId: keyof AzureBindingDefinition, value: string) => void;
}

export default function AzureForm(props: AzureFormProps) {
  const { formatMessage } = useIntl();

  const { formData, onFieldChange } = props;
  const toStatic = useDocUrl(DocLink.AlmAzureIntegration);
  return (
    <>
      <AlmBindingDefinitionFormField
        autoFocus
        help={formatMessage({ id: 'settings.almintegration.form.name.azure.help' })}
        id="name.azure"
        maxLength={200}
        onFieldChange={onFieldChange}
        propKey="key"
        value={formData.key}
      />
      <AlmBindingDefinitionFormField
        help={
          <>
            <FormattedMessage id="settings.almintegration.form.url.azure.help1" />
            <br />
            <em>https://ado.your-company.com/your_collection</em>
            <br />
            <br />
            <FormattedMessage id="settings.almintegration.form.url.azure.help2" />
            <br />
            <em>https://dev.azure.com/your_organization</em>
            <br />
            <br />
            <FormattedMessage id="settings.almintegration.form.url.pat_warning" />
          </>
        }
        id="url.azure"
        maxLength={2000}
        onFieldChange={onFieldChange}
        propKey="url"
        value={formData.url || ''}
      />
      <AlmBindingDefinitionFormField
        help={
          <FormattedMessage
            id="settings.almintegration.form.personal_access_token.azure.help"
            values={{
              pat: (
                <Link
                  enableOpenInNewTab
                  to="https://docs.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate"
                >
                  <FormattedMessage id="settings.almintegration.form.personal_access_token.azure.help.url" />
                </Link>
              ),
              permission: <strong>{'Code (Read and Write) and Identity (Read)'}</strong>,
              doc_link: (
                <Link enableOpenInNewTab to={toStatic}>
                  <FormattedMessage id="learn_more" />
                </Link>
              ),
            }}
          />
        }
        id="personal_access_token"
        isSecret
        isTextArea
        maxLength={2000}
        onFieldChange={onFieldChange}
        overwriteOnly={Boolean(formData.key)}
        propKey="personalAccessToken"
        value={formData.personalAccessToken}
      />
    </>
  );
}
