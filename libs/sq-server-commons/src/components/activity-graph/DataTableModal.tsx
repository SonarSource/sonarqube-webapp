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

import { getIntl } from '../../helpers/l10nBundle';
import styled from '@emotion/styled';
import { cssVar } from '@sonarsource/echoes-react';
import { filter, slice, sortBy } from 'lodash';
import * as React from 'react';
import { FormattedMessage } from 'react-intl';
import DateFormatter from '~shared/components/intl/DateFormatter';
import TimeFormatter from '~shared/components/intl/TimeFormatter';
import { FlagMessage, Modal } from '../../design-system';
import { translateWithParameters } from '../../helpers/l10n';
import { formatMeasure } from '~adapters/helpers/measures';
import { ParsedAnalysis, Serie } from '../../types/project-activity';
import EventInner from './EventInner';
import { getAnalysisEventsForDate } from './utils';

export interface DataTableModalProps {
  analyses: ParsedAnalysis[];
  graphEndDate?: Date;
  graphStartDate?: Date;
  onClose: () => void;
  series: Serie[];
}

type DataTableEntry = { date: Date } & { [x: string]: string | undefined };

export const MAX_DATA_TABLE_ROWS = 100;

export default function DataTableModal(props: DataTableModalProps) {
  const { analyses, series, graphEndDate, graphStartDate } = props;

  if (series.length === 0) {
    return renderModal(
      props,
      <FlagMessage variant="warning">
        <FormattedMessage id="project_activity.graphs.data_table.no_data_warning" />
      </FlagMessage>,
    );
  }

  const tableData = series.reduce(
    (acc, serie) => {
      const data = filter(
        serie.data,
        // Make sure we respect the date filtering. On the graph, this is done by dynamically
        // "zooming" on the series. Here, we actually have to "cut off" part of the serie's
        // data points.
        ({ x }) => {
          if (graphEndDate && x > graphEndDate) {
            return false;
          }
          if (graphStartDate && x < graphStartDate) {
            return false;
          }
          return true;
        },
      );

      data.forEach(({ x, y }) => {
        const key = x.getTime();
        if (acc[key] === undefined) {
          acc[key] = { date: x } as DataTableEntry;
        }

        if (y !== undefined && !(typeof y === 'number' && isNaN(y))) {
          acc[key][serie.name] = formatMeasure(y, serie.type);
        }
      });

      return acc;
    },
    {} as { [x: number]: DataTableEntry },
  );

  const metrics = series.map(({ name }) => name);
  const rows = slice(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-unary-minus
    sortBy(Object.values(tableData), ({ date }) => -date),
    0,
    MAX_DATA_TABLE_ROWS,
  ).map(({ date, ...values }) => (
    <tr key={date.getTime()}>
      <td className="sw:whitespace-nowrap">
        <DateFormatter date={date} long />
        <div className="sw:text-xs">
          <TimeFormatter date={date} />
        </div>
      </td>
      {metrics.map((metric) => (
        <td className="sw:whitespace-nowrap sw:w-[80px]" key={metric}>
          {values[metric] ?? '-'}
        </td>
      ))}
      <td>
        <ul>
          {getAnalysisEventsForDate(analyses, date).map((event) => (
            <li className="sw:mb-1" key={event.key}>
              <EventInner event={event} readonly />
            </li>
          ))}
        </ul>
      </td>
    </tr>
  ));

  const rowCount = rows.length;

  if (rowCount === 0) {
    const start = graphStartDate && <DateFormatter date={graphStartDate} long />;
    const end = graphEndDate && <DateFormatter date={graphEndDate} long />;
    let suffix = '';
    if (start && end) {
      suffix = '_x_y';
    } else if (start) {
      suffix = '_x';
    } else if (end) {
      suffix = '_y';
    }
    return renderModal(
      props,
      <FlagMessage variant="warning">
        <FormattedMessage
          id={`project_activity.graphs.data_table.no_data_warning_check_dates${suffix}`}
          values={{ start, end }}
        />
      </FlagMessage>,
    );
  }

  return renderModal(
    props,
    <>
      {rowCount === MAX_DATA_TABLE_ROWS && (
        <FlagMessage variant="warning">
          {translateWithParameters(
            'project_activity.graphs.data_table.max_lines_warning',
            MAX_DATA_TABLE_ROWS,
          )}
        </FlagMessage>
      )}
      <StyledTable className="sw:mt-2">
        <thead>
          <tr>
            <th>
              <FormattedMessage id="date" />
            </th>
            {series.map((serie) => (
              <th className="sw:whitespace-nowrap sw:w-[80px]" key={serie.name}>
                {serie.translatedName}
              </th>
            ))}
            <th>
              <FormattedMessage id="events" />
            </th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </StyledTable>
    </>,
  );
}

function renderModal(props: DataTableModalProps, children: React.ReactNode) {
  const heading = getIntl().formatMessage({ id: 'project_activity.graphs.data_table.title' });
  return (
    <Modal
      body={children}
      headerTitle={heading}
      isLarge
      onClose={props.onClose}
      primaryButton={null}
      secondaryButtonLabel={getIntl().formatMessage({ id: 'close' })}
    />
  );
}

const StyledTable = styled.table`
  width: 100%;
  & > thead > tr > th {
    position: relative;
    vertical-align: top;
    line-height: 18px;
    padding: 8px 10px;
    border-bottom: 1px solid ${cssVar('color-border-weak')};
    font-weight: 600;
  }

  & > thead > tr > th > .small {
    display: block;
    line-height: 1.4;
    font-weight: 400;
  }

  & > tfoot > tr > td {
    font-size: 93%;
    color: ${cssVar('color-text-subtle')};
    padding: 5px;
  }

  & > tbody > tr > td {
    position: relative;
    padding: 8px 10px;
    line-height: 16px;
  }

  & > tbody > tr > td.text-middle {
    vertical-align: middle;
  }
`;
