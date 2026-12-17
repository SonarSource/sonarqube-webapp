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

import { FormattedMessage } from 'react-intl';
import { Text } from '@sonarsource/echoes-react';
import { isSameDay } from 'date-fns';
import { isEmpty, max } from 'lodash';
import * as React from 'react';
import { DateRangePicker, FacetBox, FacetItem } from '~design-system';
import { BarChart } from '~shared/components/charts/BarChart';
import { longFormatterOption } from '~shared/components/intl/DateFormatter';
import DateFromNow from '~shared/components/intl/DateFromNow';
import DateTimeFormatter from '~shared/components/intl/DateTimeFormatter';
import { MetricType } from '~shared/types/metrics';
import { parseDate } from '~sq-server-commons/helpers/dates';

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { formatMeasure } from '~adapters/helpers/measures';
import { IssuesQuery } from '~sq-server-commons/types/issues';

interface Props {
  createdAfter: Date | undefined;
  createdAfterIncludesTime: boolean;
  createdAt: string;
  createdBefore: Date | undefined;
  createdInLast: string;
  fetching: boolean;
  inNewCodePeriod: boolean;
  onChange: (changes: Partial<IssuesQuery>) => void;
  onToggle: (property: string) => void;
  open: boolean;
  stats: Record<string, number> | undefined;
}

export class CreationDateFacet extends React.PureComponent<Props> {
  intl = getIntl();
  property = 'createdAt';
  static defaultProps = {
    open: true,
  };

  hasValue = () =>
    this.props.createdAfter !== undefined ||
    this.props.createdAt.length > 0 ||
    this.props.createdBefore !== undefined ||
    this.props.createdInLast.length > 0 ||
    this.props.inNewCodePeriod;

  resetTo = (changes: Partial<IssuesQuery>) => {
    this.props.onChange({
      createdAfter: undefined,
      createdAt: undefined,
      createdBefore: undefined,
      createdInLast: undefined,
      inNewCodePeriod: undefined,
      ...changes,
    });
  };

  handlePeriodChange = ({ from, to }: { from?: Date; to?: Date }) => {
    this.resetTo({ createdAfter: from, createdBefore: to });
  };

  handlePeriodClick = (period: string) => {
    this.resetTo({ createdInLast: period });
  };

  getCount() {
    const { createdAfter, createdAt, createdBefore, createdInLast } = this.props;

    let count = 0;

    if (createdInLast || createdAt) {
      count = 1;
    } else {
      if (createdAfter) {
        count++;
      }

      if (createdBefore) {
        count++;
      }
    }

    return count;
  }

  renderBarChart() {
    const { createdBefore, stats } = this.props;

    if (!stats) {
      return null;
    }

    const periods = Object.keys(stats);

    if (periods.length < 2 || periods.every((period) => !stats[period])) {
      return null;
    }

    const { formatDate } = this.intl;
    const data = periods.map((start, index) => {
      const startDate = parseDate(start);
      let endDate;
      if (index < periods.length - 1) {
        endDate = parseDate(periods[index + 1]);
        endDate.setDate(endDate.getDate() - 1);
      } else {
        endDate = createdBefore ? parseDate(createdBefore) : undefined;
      }

      const tooltipEndDate = endDate ?? new Date();
      const description = getIntl().formatMessage(
        { id: 'issues.facet.createdAt.bar_description' },
        {
          0: String(formatMeasure(stats[start], MetricType.ShortInteger)),
          1: String(formatDate(startDate, longFormatterOption)),
          2: String(formatDate(tooltipEndDate, longFormatterOption)),
        },
        { ignoreTag: true },
      );
      let tooltip = `${formatMeasure(stats[start], MetricType.ShortInteger)} ${formatDate(
        startDate,
        longFormatterOption,
      )}`;
      if (!isSameDay(tooltipEndDate, startDate)) {
        tooltip += ` - ${formatDate(tooltipEndDate, longFormatterOption)}`;
      }

      return {
        createdAfter: startDate,
        createdBefore: endDate,
        description,
        tooltip,
        x: index,
        y: stats[start],
      };
    });

    const barsWidth = Math.floor(270 / data.length);
    const width = barsWidth * data.length - 1 + 10;

    const maxValue = max(data.map((d) => d.y));
    const xValues = data.map((d) =>
      d.y === maxValue ? formatMeasure(maxValue, MetricType.ShortInteger) : '',
    );

    return (
      <BarChart
        barsWidth={barsWidth - 1}
        data={data}
        height={75}
        onBarClick={this.resetTo}
        padding={[25, 0, 5, 10]}
        width={width}
        xValues={xValues}
      />
    );
  }

  renderPeriodSelectors() {
    const { createdAfter, createdBefore } = this.props;

    return (
      <DateRangePicker
        endClearButtonLabel={getIntl().formatMessage({ id: 'clear.end' })}
        fromLabel={getIntl().formatMessage({ id: 'start_date' })}
        onChange={this.handlePeriodChange}
        separatorText={getIntl().formatMessage({ id: 'to_' })}
        startClearButtonLabel={getIntl().formatMessage({ id: 'clear.start' })}
        toLabel={getIntl().formatMessage({ id: 'end_date' })}
        value={{ from: createdAfter, to: createdBefore }}
      />
    );
  }

  renderPredefinedPeriods() {
    const { createdInLast } = this.props;

    return (
      <div className="sw:flex sw:justify-start">
        <div className="sw:flex sw:gap-1 sw:mt-2">
          <FacetItem
            active={!this.hasValue()}
            className="it__search-navigator-facet"
            name={getIntl().formatMessage({ id: 'issues.facet.createdAt.all' })}
            onClick={this.handlePeriodClick}
            small
            tooltip={getIntl().formatMessage({ id: 'issues.facet.createdAt.all' })}
            value=""
          />

          <FacetItem
            active={createdInLast === '1w'}
            className="it__search-navigator-facet"
            name={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_week' })}
            onClick={this.handlePeriodClick}
            small
            tooltip={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_week' })}
            value="1w"
          />

          <FacetItem
            active={createdInLast === '1m'}
            className="it__search-navigator-facet"
            name={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_month' })}
            onClick={this.handlePeriodClick}
            small
            tooltip={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_month' })}
            value="1m"
          />

          <FacetItem
            active={createdInLast === '1y'}
            className="it__search-navigator-facet"
            name={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_year' })}
            onClick={this.handlePeriodClick}
            small
            tooltip={getIntl().formatMessage({ id: 'issues.facet.createdAt.last_year' })}
            value="1y"
          />
        </div>
      </div>
    );
  }

  renderInner() {
    const { createdAfter, createdAfterIncludesTime, createdAt } = this.props;

    if (!isEmpty(createdAt)) {
      return (
        <div className="search-navigator-facet-container">
          <DateTimeFormatter date={this.props.createdAt} />
          <br />
          <Text isSubtle>
            <DateFromNow date={this.props.createdAt} />
          </Text>
        </div>
      );
    }

    if (createdAfter && createdAfterIncludesTime) {
      return (
        <div className="search-navigator-facet-container">
          <strong>
            <FormattedMessage id="after" />{' '}
          </strong>
          <DateTimeFormatter date={createdAfter} />
        </div>
      );
    }

    return (
      <div>
        <div className="sw:flex sw:justify-center">{this.renderBarChart()}</div>

        {this.renderPeriodSelectors()}

        {this.renderPredefinedPeriods()}
      </div>
    );
  }

  render() {
    const { fetching, open } = this.props;

    const count = this.getCount();
    const headerId = `facet_${this.property}`;

    return (
      <FacetBox
        className="it__search-navigator-facet-box it__search-navigator-facet-header"
        count={count}
        countLabel={getIntl().formatMessage(
          { id: 'x_selected' },
          { 0: String(count) },
          { ignoreTag: true },
        )}
        data-property={this.property}
        id={headerId}
        loading={fetching}
        name={getIntl().formatMessage({ id: ['issues.facet', this.property].join('.') })}
        onClear={() => {
          this.resetTo({});
        }}
        onClick={() => {
          this.props.onToggle(this.property);
        }}
        open={open}
      >
        {this.renderInner()}
      </FacetBox>
    );
  }
}
