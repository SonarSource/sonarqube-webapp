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

interface Props {
  name: string;
  value: string | null;
}

export default function ParameterChange({ name, value }: Props) {
  const { formatMessage } = useIntl();

  return (
    <p className="sw:break-words">
      {value == null
        ? formatMessage(
            { id: 'quality_profiles.changelog.parameter_reset_to_default_value' },
            { 0: String(name) },
            { ignoreTag: true },
          )
        : formatMessage(
            { id: 'quality_profiles.parameter_set_to' },
            { 0: String(name), 1: String(value) },
            { ignoreTag: true },
          )}
    </p>
  );
}
