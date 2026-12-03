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

import { SearchInput } from '@sonarsource/echoes-react';
import { debounce } from 'lodash';
import { ComponentProps, useCallback, useEffect, useMemo, useState } from 'react';
import { isDefined } from '../helpers/types';

const DEBOUNCE_DELAY = 250;

type EchoesSearchInputProps = ComponentProps<typeof SearchInput>;

export interface DebouncedSearchInputProps extends Omit<EchoesSearchInputProps, 'value'> {
  debounceDelay?: number;
  value?: EchoesSearchInputProps['value'];
}

/**
 * Echoes search input with debounced change notifications.
 */
export function DebouncedSearchInput({
  debounceDelay = DEBOUNCE_DELAY,
  onChange,
  value: externalValue,
  ...props
}: Readonly<DebouncedSearchInputProps>) {
  const [internalValue, setInternalValue] = useState(externalValue ?? '');

  useEffect(() => {
    // let the parent control the initial value and reset the value
    // otherwise internal value will be used.
    if (externalValue === '' || (isDefined(externalValue) && internalValue === '')) {
      setInternalValue(externalValue);
    }
  }, [externalValue]); // eslint-disable-line react-hooks/exhaustive-deps

  // Create debounced onChange callback
  const debouncedOnChange = useMemo(
    () => debounce(onChange, debounceDelay),
    [onChange, debounceDelay],
  );

  // Handle immediate internal state updates and debounced external updates
  const handleChange = useCallback(
    (value: string) => {
      // Update internal state immediately for responsive UI
      setInternalValue(value);

      // Debounce the external onChange callback
      if (value.length >= (props.minLength ?? 0) || value.length === 0) {
        debouncedOnChange(value);
      }
    },
    [debouncedOnChange, props.minLength],
  );

  return <SearchInput {...props} onChange={handleChange} value={internalValue} />;
}
