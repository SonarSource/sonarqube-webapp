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

import { IconCheckCircle, IconError, Text } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { FormField } from '../../design-system';

interface Props {
  children: (props: { isInvalid?: boolean; isValid?: boolean }) => React.ReactNode;
  description?: string;
  dirty: boolean;
  error: string | undefined;
  id?: string;
  label?: React.ReactNode;
  required?: boolean;
  touched: boolean | undefined;
}

export default function ModalValidationField(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { description, dirty, error, label, id, required } = props;

  const isValid = dirty && props.touched && error === undefined;
  const showError = dirty && props.touched && error !== undefined;
  return (
    <FormField
      htmlFor={id}
      label={label}
      required={required}
      requiredAriaLabel={formatMessage({ id: 'field_required' })}
    >
      <div className="sw:flex sw:items-center sw:justify-between">
        {props.children({ isInvalid: showError, isValid })}
        {showError && <IconError className="sw:ml-2" color="echoes-color-icon-danger" />}
        {isValid && <IconCheckCircle className="sw:ml-2" color="echoes-color-icon-success" />}
      </div>

      <div aria-live="assertive">
        {isValid && (
          <span className="sw:mt-2 sw:sr-only">
            <FormattedMessage id="valid_input" />
          </span>
        )}
        {showError && (
          <Text className="sw:mt-2" colorOverride="echoes-color-text-danger">
            {error}
          </Text>
        )}
      </div>

      {description !== undefined && (
        <Text className="sw:mt-2" isSubtle>
          {description}
        </Text>
      )}
    </FormField>
  );
}
