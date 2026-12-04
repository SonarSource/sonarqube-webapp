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
import { ContentCell, NumericalCell, RatingCell } from '~design-system';
import { isPortfolioLike } from '~shared/helpers/component';
import { MetricKey } from '~shared/types/metrics';
import {
  CCT_SOFTWARE_QUALITY_METRICS,
  OLD_TO_NEW_TAXONOMY_METRICS_MAP,
} from '~sq-server-commons/helpers/constants';

import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';
import { ComponentMeasure } from '~sq-server-commons/types/types';

interface ComponentsHeaderProps {
  baseComponent?: ComponentMeasure;
  canBePinned?: boolean;
  isScaEnabled?: boolean;
  metrics: string[];
  rootComponent: ComponentMeasure;
  showAnalysisDate?: boolean;
  title?: string;
}

const SHORT_NAME_METRICS = [
  ...CCT_SOFTWARE_QUALITY_METRICS,
  MetricKey.duplicated_lines_density,
  MetricKey.new_ncloc,
  MetricKey.new_coverage,
  MetricKey.new_duplicated_lines_density,
];

export default function ComponentsHeader(props: ComponentsHeaderProps) {
  const { formatMessage } = useIntl();

  const {
    baseComponent,
    canBePinned = true,
    isScaEnabled,
    metrics,
    rootComponent,
    showAnalysisDate,
    title,
  } = props;
  const { data: isStandardMode = false } = useStandardExperienceModeQuery();
  const isPortfolio = isPortfolioLike(rootComponent.qualifier);
  let columns: string[] = [];
  let Cell: typeof NumericalCell;
  if (isPortfolio) {
    columns = [
      formatMessage({ id: 'metric_domain.Releasability' }),
      formatMessage({ id: 'portfolio.metric_domain.security' }),
      formatMessage({ id: 'metric_domain.Reliability' }),
      formatMessage({ id: 'metric_domain.Maintainability' }),
      formatMessage({ id: 'portfolio.metric_domain.security_review' }),
      ...(isScaEnabled ? [formatMessage({ id: 'metric_domain.DependencyRisks' })] : []),
      formatMessage({ id: 'metric.ncloc.name' }),
    ];

    if (showAnalysisDate) {
      columns.push(formatMessage({ id: 'code.last_analysis_date' }));
    }

    Cell = RatingCell;
  } else {
    columns = metrics.map((m: MetricKey) => {
      const metric = isStandardMode ? m : (OLD_TO_NEW_TAXONOMY_METRICS_MAP[m] ?? m);

      return formatMessage({
        id: [
          'metric',
          metric,
          SHORT_NAME_METRICS.includes(metric as MetricKey) ? 'short_name' : 'name',
        ].join('.'),
      });
    });

    Cell = NumericalCell;
  }

  return (
    <>
      {canBePinned && <ContentCell aria-label={formatMessage({ id: 'code.pin' })} />}
      <ContentCell aria-label={formatMessage({ id: 'code.name' })}>{title}</ContentCell>
      {baseComponent &&
        columns.map((column) => (
          <Cell className="sw:whitespace-nowrap" key={column}>
            {column}
          </Cell>
        ))}
    </>
  );
}
