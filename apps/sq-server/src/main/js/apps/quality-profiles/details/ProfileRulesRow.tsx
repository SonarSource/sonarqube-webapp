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
import { Text } from '@sonarsource/echoes-react';
import { ContentCell, Link, NumericalCell, TableRow } from '~design-system';
import { isDefined } from '~shared/helpers/types';
import { MetricType } from '~shared/types/metrics';
import { RuleType } from '~shared/types/rules';

import { getRulesUrl } from '~sq-server-commons/helpers/urls';
import { formatMeasure } from '~adapters/helpers/measures';
import { RulesFacetName } from '~sq-server-commons/types/rules';

interface Props {
  className?: string;
  count: number | null;
  propertyName?:
    | RulesFacetName.CleanCodeAttributeCategories
    | RulesFacetName.ImpactSoftwareQualities;
  propertyValue?: string;
  qprofile: string;
  title: string;
  total: number | null;
  type?: RuleType;
}

export default function ProfileRulesRow(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { qprofile, count, className, propertyName, propertyValue, title, total, type } = props;

  const typeOrCCTQuery = {
    ...(propertyName ? { [propertyName]: propertyValue } : {}),
    ...(type ? { types: type } : {}),
  };
  const activeRulesUrl = getRulesUrl({
    qprofile,
    activation: 'true',
    ...typeOrCCTQuery,
  });
  const inactiveRulesUrl = getRulesUrl({
    qprofile,
    activation: 'false',
    ...typeOrCCTQuery,
  });
  let inactiveCount = null;
  if (count != null && total != null) {
    inactiveCount = total - count;
  }

  return (
    <TableRow className={className}>
      <ContentCell className="sw:pl-4">{title}</ContentCell>
      <NumericalCell>
        {isDefined(count) && count > 0 ? (
          <Link
            aria-label={formatMessage(
              { id: 'quality_profile.rules.see_x_active_x_rules' },
              { 0: String(count), 1: String(props.title) },
              { ignoreTag: true },
            )}
            to={activeRulesUrl}
          >
            {formatMeasure(count, MetricType.ShortInteger)}
          </Link>
        ) : (
          <Text isSubtle>0</Text>
        )}
      </NumericalCell>
      <NumericalCell className="sw:pr-4">
        {isDefined(inactiveCount) && inactiveCount > 0 ? (
          <Link
            aria-label={formatMessage(
              { id: 'quality_profile.rules.see_x_inactive_x_rules' },
              { 0: String(inactiveCount), 1: String(title) },
              { ignoreTag: true },
            )}
            to={inactiveRulesUrl}
          >
            {formatMeasure(inactiveCount, MetricType.ShortInteger)}
          </Link>
        ) : (
          <Text isSubtle>0</Text>
        )}
      </NumericalCell>
    </TableRow>
  );
}
