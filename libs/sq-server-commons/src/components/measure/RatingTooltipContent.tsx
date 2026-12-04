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

import { FormattedMessage, useIntl } from 'react-intl';
import { MetricKey, MetricType } from '~shared/types/metrics';
import withAppStateContext from '../../context/app-state/withAppStateContext';

import { isDiffMetric } from '../../helpers/measures';
import {
  DIFF_METRIC_PREFIX_LENGTH,
  GRID_INDEX_OFFSET,
  PERCENT_MULTIPLIER,
  getMaintainabilityGrid,
} from '../../helpers/ratings';
import { formatMeasure } from '~adapters/helpers/measures';
import { AppState } from '../../types/appstate';
import { GlobalSettingKeys } from '../../types/settings';
import { KNOWN_RATINGS } from './utils';

interface RatingTooltipContentProps {
  appState: AppState;
  metricKey: MetricKey | string;
  value: number | string;
}

function RatingTooltipContent(props: Readonly<RatingTooltipContentProps>) {
  const { formatMessage } = useIntl();

  const {
    appState: { settings },
    metricKey,
    value,
  } = props;

  const finalMetricKey = isDiffMetric(metricKey)
    ? metricKey.slice(DIFF_METRIC_PREFIX_LENGTH)
    : metricKey;

  if (!KNOWN_RATINGS.includes(finalMetricKey)) {
    return null;
  }

  const rating = Number(value);
  const ratingLetter = formatMeasure(value, MetricType.Rating);

  if (
    finalMetricKey !== MetricKey.sqale_rating &&
    finalMetricKey !== 'maintainability_rating' &&
    finalMetricKey !== MetricKey.software_quality_maintainability_rating
  ) {
    return <FormattedMessage id={['metric', finalMetricKey, 'tooltip', ratingLetter].join('.')} />;
  }

  const maintainabilityGrid = getMaintainabilityGrid(settings[GlobalSettingKeys.RatingGrid] ?? '');
  const maintainabilityRatingThreshold =
    maintainabilityGrid[Math.floor(rating) - GRID_INDEX_OFFSET];

  const metricForTooltipText =
    finalMetricKey === 'maintainability_rating' ? MetricKey.sqale_rating : finalMetricKey;

  return (
    // Required to correctly satisfy the context typing
    // eslint-disable-next-line react/jsx-no-useless-fragment
    <>
      {rating === 1
        ? formatMessage(
            { id: `metric.${metricForTooltipText}.tooltip.A` },
            {
              0: String(
                formatMeasure(maintainabilityGrid[0] * PERCENT_MULTIPLIER, MetricType.Percent),
              ),
            },
            { ignoreTag: true },
          )
        : formatMessage(
            { id: `metric.${metricForTooltipText}.tooltip` },
            {
              0: String(ratingLetter),
              1: String(
                formatMeasure(
                  maintainabilityRatingThreshold * PERCENT_MULTIPLIER,
                  MetricType.Percent,
                ),
              ),
            },
            { ignoreTag: true },
          )}
    </>
  );
}

export default withAppStateContext(RatingTooltipContent);
