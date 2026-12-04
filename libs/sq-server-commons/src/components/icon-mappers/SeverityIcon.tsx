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
import * as React from 'react';
import { isDefined } from '~shared/helpers/types';
import {
  IconProps,
  SeverityBlockerIcon,
  SeverityCriticalIcon,
  SeverityInfoIcon,
  SeverityMajorIcon,
  SeverityMinorIcon,
} from '../../design-system';

interface Props extends IconProps {
  severity: string | null | undefined;
}

const severityIcons: Record<string, (props: IconProps) => React.ReactElement<any>> = {
  blocker: SeverityBlockerIcon,
  critical: SeverityCriticalIcon,
  major: SeverityMajorIcon,
  minor: SeverityMinorIcon,
  info: SeverityInfoIcon,
};

export default function SeverityIcon({ severity, ...iconProps }: Omit<Props, 'label'>) {
  const { formatMessage } = useIntl();

  if (!isDefined(severity)) {
    return null;
  }

  const DesiredIcon = severityIcons[severity.toLowerCase()];
  return DesiredIcon ? (
    <DesiredIcon
      {...iconProps}
      aria-label={formatMessage({ id: ['severity', severity].join('.') })}
    />
  ) : null;
}
