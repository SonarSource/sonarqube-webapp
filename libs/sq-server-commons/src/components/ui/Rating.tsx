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
import classNames from 'classnames';
import * as React from 'react';
import { MetricType } from '~shared/types/metrics';

import { formatMeasure } from '~adapters/helpers/measures';
import './Rating.css';

interface Props extends React.AriaAttributes {
  className?: string;
  muted?: boolean;
  small?: boolean;
  value: string | number | undefined;
}

export default function Rating({ className, muted = false, value, ...ariaAttrs }: Props) {
  const { formatMessage } = useIntl();

  if (value === undefined) {
    return (
      <span
        aria-label={formatMessage({ id: 'metric.no_rating' })}
        className={classNames('no-rating', { 'rating-muted': muted }, className)}
        {...ariaAttrs}
      >
        –
      </span>
    );
  }

  const formatted = formatMeasure(value, MetricType.Rating);

  return (
    <span
      aria-label={formatMessage(
        { id: 'metric.has_rating_X' },
        { 0: String(formatted) },
        { ignoreTag: true },
      )}
      className={classNames('rating', `rating-${formatted}`, { 'rating-muted': muted }, className)}
      {...ariaAttrs}
    >
      {formatted}
    </span>
  );
}
