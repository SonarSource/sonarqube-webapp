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

import { Link } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { ToggleButton } from '~design-system';

import { HotspotFilters, HotspotStatusFilter } from '~sq-server-commons/types/security-hotspots';

export interface FilterBarProps {
  filters: HotspotFilters;
  isStaticListOfHotspots: boolean;
  onChangeFilters: (filters: Partial<HotspotFilters>) => void;
  onShowAllHotspots: VoidFunction;
}

export enum AssigneeFilterOption {
  ALL = 'all',
  ME = 'me',
}

export default function HotspotFilterByStatus(props: FilterBarProps) {
  const { formatMessage } = useIntl();
  const statusOptions: Array<{ label: string; value: HotspotStatusFilter }> = [
    {
      value: HotspotStatusFilter.TO_REVIEW,
      label: formatMessage({ id: 'hotspot.filters.status.to_review' }),
    },
    {
      value: HotspotStatusFilter.ACKNOWLEDGED,
      label: formatMessage({ id: 'hotspot.filters.status.acknowledged' }),
    },
    {
      value: HotspotStatusFilter.FIXED,
      label: formatMessage({ id: 'hotspot.filters.status.fixed' }),
    },
    {
      value: HotspotStatusFilter.SAFE,
      label: formatMessage({ id: 'hotspot.filters.status.safe' }),
    },
  ];

  const { filters, isStaticListOfHotspots } = props;

  return (
    <div className="sw:flex sw:flex-col sw:justify-between sw:py-4">
      {isStaticListOfHotspots ? (
        <FormattedMessage
          id="hotspot.filters.by_file_or_list_x"
          values={{
            show_all_link: (
              <Link className="sw:ml-1" highlight="current-color" onClick={props.onShowAllHotspots}>
                <FormattedMessage id="hotspot.filters.show_all" />
              </Link>
            ),
          }}
        />
      ) : (
        <ToggleButton
          aria-label={formatMessage({ id: 'hotspot.filters.status' })}
          onChange={(status: HotspotStatusFilter) => {
            props.onChangeFilters({ status });
          }}
          options={statusOptions}
          value={statusOptions.find((status) => status.value === filters.status)?.value}
        />
      )}
    </div>
  );
}
