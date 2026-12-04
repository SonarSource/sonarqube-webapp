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
import { Button, ButtonVariety, Heading } from '@sonarsource/echoes-react';
import { BasicSeparator } from '../../design-system';

import ModeBanner from './ModeBanner';

interface Props {
  clearAllButtonLabel?: string;
  clearAllButtonVariety?: ButtonVariety;
  displayModeBanner?: boolean;
  displayReset: boolean;
  onReset: () => void;
  title?: string;
}

/**
 * @deprecated Use FiltersHeader from shared, but be warned it does not have ModeBanner support.
 */
export default function FiltersHeader({
  clearAllButtonLabel,
  clearAllButtonVariety = ButtonVariety.DangerOutline,
  displayModeBanner = true,
  displayReset,
  onReset,
  title,
}: Readonly<Props>) {
  const { formatMessage } = useIntl();

  return (
    <div className="sw:mb-5">
      <div className="sw:flex sw:h-900 sw:items-center sw:justify-between">
        <Heading as="h2" size="medium">
          {title ?? formatMessage({ id: 'filters' })}
        </Heading>

        {displayReset && (
          <Button onClick={onReset} variety={clearAllButtonVariety}>
            {clearAllButtonLabel ?? formatMessage({ id: 'clear_all_filters' })}
          </Button>
        )}
      </div>

      {displayModeBanner && <ModeBanner as="facetBanner" />}
      <BasicSeparator className="sw:mt-4" />
    </div>
  );
}
