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
import { ButtonIcon, ButtonVariety, IconDelete } from '@sonarsource/echoes-react';
import { InputField } from '~design-system';
import { ExtendedSettingDefinition } from '~shared/types/settings';

import { DefinitionV2 } from '~sq-server-commons/types/settings';
import { getPropertyName } from '../../utils';

interface Props {
  definition: ExtendedSettingDefinition | DefinitionV2;
  isReadOnly?: boolean;
  onFieldChange: (value: string[]) => void;
  placeholder?: string;
  settingValue?: string[];
}

export default function AuthenticationMultiValueField(props: Props) {
  const { formatMessage } = useIntl();

  const { settingValue = [], definition, isReadOnly = false, placeholder: placeHolder } = props;

  const displayValue = isReadOnly ? settingValue : [...settingValue, ''];

  const handleSingleInputChange = (index: number, value: string) => {
    const newValue = [...settingValue];
    newValue.splice(index, 1, value);
    props.onFieldChange(newValue);
  };

  const handleDeleteValue = (index: number) => {
    const newValue = [...settingValue];
    newValue.splice(index, 1);
    props.onFieldChange(newValue);
  };

  return (
    <div>
      <ul>
        {displayValue.map((value, index) => {
          const isNotLast = index !== displayValue.length - 1;
          return (
            <li className="sw:flex sw:mb-2" key={index}>
              <InputField
                disabled={isReadOnly}
                id={definition.key}
                maxLength={4000}
                name={definition.key}
                onChange={(e) => {
                  handleSingleInputChange(index, e.currentTarget.value);
                }}
                placeholder={placeHolder}
                size="large"
                type="text"
                value={displayValue[index]}
              />

              {isNotLast && !isReadOnly && (
                <div className="sw:ml-2">
                  <ButtonIcon
                    Icon={IconDelete}
                    ariaLabel={formatMessage(
                      { id: 'settings.definition.delete_value' },
                      { 0: String(getPropertyName(definition)), 1: String(value) },
                      { ignoreTag: true },
                    )}
                    className="js-remove-value"
                    onClick={() => {
                      handleDeleteValue(index);
                    }}
                    variety={ButtonVariety.DangerGhost}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
