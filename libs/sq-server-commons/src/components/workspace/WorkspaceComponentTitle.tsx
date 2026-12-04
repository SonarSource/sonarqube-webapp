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
import { isDefined } from '~shared/helpers/types';
import { QualifierIcon } from '../../design-system';

import { collapsePath } from '../../helpers/path';
import { ComponentDescriptor } from './context';

interface Props {
  component: ComponentDescriptor;
  limited?: boolean;
}

export default function WorkspaceComponentTitle({ component, limited }: Props) {
  const { formatMessage } = useIntl();

  const { name = '—' } = component;
  return (
    <>
      {isDefined(component.qualifier) && (
        <QualifierIcon
          aria-label={formatMessage({ id: ['qualifier', component.qualifier].join('.') })}
          className="sw:mr-1"
          qualifier={component.qualifier}
        />
      )}
      {limited ? collapsePath(name, 15) : name}
    </>
  );
}
