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

import { ReactNode } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { MetricKey } from '~shared/types/metrics';
import { Badge, FlagMessage, MultiSelectMenu } from '../../design-system';
import { DEPRECATED_ACTIVITY_METRICS } from '../../helpers/constants';
import { getLocalizedMetricName } from '../../helpers/l10n';
import { getDeprecatedTranslationKeyForTooltip } from './utils';

export interface AddGraphMetricPopupProps {
  elements: string[];
  filterSelected: (query: string, selectedElements: string[]) => string[];
  metricsTypeFilter?: string[];
  onSearch: (query: string) => Promise<void>;
  onSelect: (item: string) => void;
  onUnselect: (item: string) => void;
  popupPosition?: any;
  selectedElements: string[];
}

export default function AddGraphMetricPopup({
  elements,
  metricsTypeFilter,
  ...props
}: Readonly<AddGraphMetricPopupProps>) {
  const intl = useIntl();
  const { formatMessage } = intl;
  let footerNode: ReactNode = '';

  if (props.selectedElements.length >= 6) {
    footerNode = (
      <FlagMessage className="sw:m-2" variant="info">
        <FormattedMessage id="project_activity.graphs.custom.add_metric_info" />
      </FlagMessage>
    );
  } else if (metricsTypeFilter && metricsTypeFilter.length > 0) {
    footerNode = (
      <FlagMessage className="sw:m-2" variant="info">
        <FormattedMessage
          id="project_activity.graphs.custom.type_x_message"
          ignoreTag
          values={{
            0: String(
              metricsTypeFilter
                .map((type: string) => formatMessage({ id: ['metric.type', type].join('.') }))
                .sort((a, b) => a.localeCompare(b))
                .join(', '),
            ),
          }}
        />
      </FlagMessage>
    );
  }

  const renderAriaLabel = (key: MetricKey) => {
    const metricName = getLocalizedMetricName({ key });
    const isDeprecated = DEPRECATED_ACTIVITY_METRICS.includes(key);

    return isDeprecated ? `${metricName} (${formatMessage({ id: 'deprecated' })})` : metricName;
  };

  const renderLabel = (key: MetricKey) => {
    const metricName = getLocalizedMetricName({ key });
    const isDeprecated = DEPRECATED_ACTIVITY_METRICS.includes(key);

    return (
      <>
        {metricName}
        {isDeprecated && <Badge className="sw:ml-1">{formatMessage({ id: 'deprecated' })}</Badge>}
      </>
    );
  };

  const renderTooltip = (key: MetricKey) => {
    const isDeprecated = DEPRECATED_ACTIVITY_METRICS.includes(key);
    if (isDeprecated) {
      return <FormattedMessage id={getDeprecatedTranslationKeyForTooltip(key)} tagName="div" />;
    }

    return null;
  };
  return (
    <MultiSelectMenu
      allowNewElements={false}
      allowSelection={props.selectedElements.length < 6}
      createElementLabel=""
      elements={elements}
      filterSelected={props.filterSelected}
      footerNode={footerNode}
      listSize={0}
      noResultsLabel={formatMessage({ id: 'no_results' }, {}, { ignoreTag: true })}
      onSearch={props.onSearch}
      onSelect={(item: string) => {
        if (elements.includes(item)) {
          props.onSelect(item);
        }
      }}
      onUnselect={props.onUnselect}
      placeholder={formatMessage({ id: 'search.search_for_metrics' })}
      renderAriaLabel={renderAriaLabel}
      renderLabel={renderLabel}
      renderTooltip={renderTooltip}
      searchInputAriaLabel={formatMessage({
        id: 'project_activity.graphs.custom.select_metric',
      })}
      selectedElements={props.selectedElements}
    />
  );
}
