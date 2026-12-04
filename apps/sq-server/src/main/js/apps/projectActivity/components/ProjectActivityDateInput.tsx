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
import { Button, ButtonGroup, Label } from '@sonarsource/echoes-react';
import * as React from 'react';
import { DateRangePicker } from '~design-system';

import { Query } from '../utils';

import { FormattedMessage } from 'react-intl';

interface Props {
  from?: Date;
  onChange: (changes: Partial<Query>) => void;
  to?: Date;
}

export default class ProjectActivityDateInput extends React.PureComponent<Props> {
  handleChange = ({ from, to }: { from?: Date; to?: Date }) => {
    this.props.onChange({ from, to });
  };

  handleResetClick = () => {
    this.props.onChange({ from: undefined, to: undefined });
  };

  render() {
    return (
      <ButtonGroup>
        <Label htmlFor="date-from">
          <FormattedMessage id="project_activity.filter_date_range" />
        </Label>
        <DateRangePicker
          className="sw:w-abs-350"
          endClearButtonLabel={getIntl().formatMessage({ id: 'clear.end' })}
          fromLabel={getIntl().formatMessage({ id: 'start_date' })}
          onChange={this.handleChange}
          separatorText={getIntl().formatMessage({ id: 'to_' })}
          startClearButtonLabel={getIntl().formatMessage({ id: 'clear.start' })}
          toLabel={getIntl().formatMessage({ id: 'end_date' })}
          value={{ from: this.props.from, to: this.props.to }}
        />
        <Button
          className="sw:ml-2"
          isDisabled={this.props.from === undefined && this.props.to === undefined}
          onClick={this.handleResetClick}
        >
          <FormattedMessage id="project_activity.reset_dates" />
        </Button>
      </ButtonGroup>
    );
  }
}
