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
import { FormField, ToggleButton } from '~design-system';

import {
  AlmKeys,
  BitbucketCloudBindingDefinition,
  BitbucketServerBindingDefinition,
} from '~sq-server-commons/types/alm-settings';
import BitbucketCloudForm from './BitbucketCloudForm';
import BitbucketServerForm from './BitbucketServerForm';

export interface BitbucketFormProps {
  /**
   * Whether to show the Server/Cloud toggle. False when the variant is already settled, which
   * happens either because an existing binding is being edited or because the caller opened the
   * form for one specific variant.
   */
  canChooseVariant: boolean;
  formData: BitbucketServerBindingDefinition | BitbucketCloudBindingDefinition;
  onFieldChange: (
    fieldId: keyof (BitbucketServerBindingDefinition & BitbucketCloudBindingDefinition),
    value: string,
  ) => void;
  onVariantChange: (variant: AlmKeys.BitbucketServer | AlmKeys.BitbucketCloud) => void;
  variant?: AlmKeys.BitbucketServer | AlmKeys.BitbucketCloud;
}

export default function BitbucketForm(props: Readonly<BitbucketFormProps>) {
  const { formatMessage } = useIntl();

  const { canChooseVariant, formData, variant } = props;

  return (
    <>
      {canChooseVariant && (
        <FormField
          label={formatMessage({ id: 'settings.almintegration.form.choose_bitbucket_variant' })}
        >
          <div>
            <ToggleButton
              label={formatMessage({ id: 'settings.almintegration.form.choose_bitbucket_variant' })}
              onChange={props.onVariantChange}
              options={[
                {
                  label: formatMessage({ id: 'alm.bitbucket.long' }),
                  value: AlmKeys.BitbucketServer,
                },
                {
                  label: formatMessage({ id: 'alm.bitbucketcloud.long' }),
                  value: AlmKeys.BitbucketCloud,
                },
              ]}
              value={variant}
            />
          </div>
        </FormField>
      )}

      {variant !== undefined && (
        <>
          {variant === AlmKeys.BitbucketServer && (
            <BitbucketServerForm
              formData={formData as BitbucketServerBindingDefinition}
              onFieldChange={props.onFieldChange}
            />
          )}

          {variant === AlmKeys.BitbucketCloud && (
            <BitbucketCloudForm
              formData={formData as BitbucketCloudBindingDefinition}
              onFieldChange={props.onFieldChange}
            />
          )}
        </>
      )}
    </>
  );
}
