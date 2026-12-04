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
import * as React from 'react';
import { DatePicker, FacetBox } from '~design-system';

import { CodingRulesQuery } from '~sq-server-commons/types/coding-rules';

interface Props {
  onChange: (changes: Partial<CodingRulesQuery>) => void;
  onToggle: (property: keyof CodingRulesQuery) => void;
  open: boolean;
  value?: Date;
}

export default class AvailableSinceFacet extends React.PureComponent<Props> {
  property: keyof CodingRulesQuery = 'availableSince';

  handleHeaderClick = () => {
    this.props.onToggle(this.property);
  };

  handleClear = () => {
    this.props.onChange({ availableSince: undefined });
  };

  handlePeriodChange = (date: Date | undefined) => {
    this.props.onChange({ availableSince: date });
  };

  render() {
    const { open, value } = this.props;
    const headerId = `facet_${this.property}`;
    const count = value ? 1 : undefined;

    return (
      <FacetBox
        className="it__search-navigator-facet-box"
        count={count}
        countLabel={
          count
            ? getIntl().formatMessage(
                { id: 'x_selected' },
                { 0: String(count) },
                { ignoreTag: true },
              )
            : undefined
        }
        data-property={this.property}
        id={headerId}
        name={getIntl().formatMessage({ id: 'coding_rules.facet.available_since' })}
        onClear={this.handleClear}
        onClick={this.handleHeaderClick}
        open={open}
      >
        {open && (
          <DatePicker
            alignRight
            clearButtonLabel={getIntl().formatMessage({ id: 'clear' })}
            name="available-since"
            onChange={this.handlePeriodChange}
            placeholder={getIntl().formatMessage({ id: 'date' })}
            showClearButton
            size="auto"
            value={value}
          />
        )}
      </FacetBox>
    );
  }
}
