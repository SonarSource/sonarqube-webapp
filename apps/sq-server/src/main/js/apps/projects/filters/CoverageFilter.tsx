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

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { CoverageIndicator } from '~design-system';
import { MetricKey } from '~shared/types/metrics';
import { RawQuery } from '~shared/types/router';
import { translateWithParameters } from '~sq-server-commons/helpers/l10n';
import {
  getCoverageRatingAverageValue,
  getCoverageRatingLabel,
} from '~sq-server-commons/helpers/ratings';
import { Facet } from '../types';
import RangeFacetBase from './RangeFacetBase';

import { FormattedMessage, useIntl } from 'react-intl';

export interface Props {
  facet?: Facet;
  maxFacetValue?: number;
  onQueryChange: (change: RawQuery) => void;
  property?: string;
  value?: any;
}

const NO_DATA_OPTION = 6;

export default function CoverageFilter(props: Props) {
  const { formatMessage } = useIntl();

  const { facet, maxFacetValue, property = MetricKey.coverage, value } = props;

  return (
    <RangeFacetBase
      facet={facet}
      getFacetValueForOption={getFacetValueForOption}
      header={formatMessage({ id: 'metric_domain.Coverage' })}
      highlightUnder={1}
      highlightUnderMax={5}
      maxFacetValue={maxFacetValue}
      onQueryChange={props.onQueryChange}
      options={[1, 2, 3, 4, 5, 6]}
      property={property}
      renderAccessibleLabel={renderAccessibleLabel}
      renderOption={renderOption}
      value={value}
    />
  );
}

function getFacetValueForOption(facet: Facet, option: number): number {
  const map = ['80.0-*', '70.0-80.0', '50.0-70.0', '30.0-50.0', '*-30.0', 'NO_DATA'];
  return facet[map[option - 1]];
}

function renderAccessibleLabel(option: number) {
  return option < NO_DATA_OPTION
    ? getIntl().formatMessage({
        id: ['projects.facets.coverage.label', option.toString()].join('.'),
      })
    : translateWithParameters(
        'projects.facets.label_no_data_x',
        getIntl().formatMessage({ id: 'metric_domain.Coverage' }),
      );
}

function renderOption(option: number) {
  return (
    <div className="sw:flex sw:items-center">
      {option < NO_DATA_OPTION && (
        <CoverageIndicator size="xs" value={getCoverageRatingAverageValue(option)} />
      )}
      <span className="sw:ml-2">
        {option < NO_DATA_OPTION ? (
          getCoverageRatingLabel(option)
        ) : (
          <span className="sw:ml-4">
            <FormattedMessage id="no_data" />
          </span>
        )}
      </span>
    </div>
  );
}
