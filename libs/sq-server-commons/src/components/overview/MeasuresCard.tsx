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

import { Badge, Label, LinkHighlight, LinkStandalone } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { To } from 'react-router';
import { DeprecatedBadge } from '~shared/components/badges/DeprecatedBadge';
import { MetricKey } from '~shared/types/metrics';

import { localizeMetric } from '../../helpers/measures';

export interface MeasuresCardProps {
  failed?: boolean;
  icon?: React.ReactElement<any>;
  isDeprecated?: boolean;
  label: string;
  metric: MetricKey;
  url: To;
  value?: string;
}

export default function MeasuresCard(
  props: React.PropsWithChildren<MeasuresCardProps & React.HTMLAttributes<HTMLDivElement>>,
) {
  const { formatMessage } = useIntl();

  const { failed, children, metric, icon, value, url, label, isDeprecated } = props;

  return (
    <div>
      <div className="sw:flex sw:items-center sw:gap-2">
        <Label as="span" className="sw:whitespace-nowrap">
          <FormattedMessage id={label} />
        </Label>

        {isDeprecated && <DeprecatedBadge />}
        {failed && (
          <Badge variety="danger">
            <FormattedMessage id="overview.measures.failed_badge" />
          </Badge>
        )}
      </div>
      <div className="sw:flex sw:items-center sw:mt-1 sw:justify-between sw:font-semibold">
        <LinkStandalone
          aria-label={
            value
              ? formatMessage(
                  { id: 'overview.see_more_details_on_x_of_y' },
                  { 0: String(value), 1: String(localizeMetric(metric)) },
                  { ignoreTag: true },
                )
              : formatMessage(
                  { id: 'no_measure_value_x' },
                  { 0: String(localizeMetric(metric)) },
                  { ignoreTag: true },
                )
          }
          className="it__overview-measures-value sw:text-lg"
          highlight={LinkHighlight.Default}
          to={url}
        >
          {value || '-'}
        </LinkStandalone>

        {icon}
      </div>
      {children && <div className="sw:flex sw:flex-col">{children}</div>}
    </div>
  );
}
