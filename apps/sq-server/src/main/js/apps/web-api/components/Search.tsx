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

import { Checkbox } from '@sonarsource/echoes-react';
import { DebouncedSearchInput } from '~shared/components/DebouncedSearchInput';
import DocumentationLink from '~sq-server-commons/components/common/DocumentationLink';
import { DocLink } from '~sq-server-commons/helpers/doc-links';

import { Query } from '../utils';

import { FormattedMessage, useIntl } from 'react-intl';

interface Props {
  onSearch: (search: string) => void;
  onToggleDeprecated: () => void;
  onToggleInternal: () => void;
  query: Query;
}

export default function Search(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { query, onToggleInternal, onToggleDeprecated } = props;

  return (
    <div>
      <div>
        <DebouncedSearchInput
          className="sw:w-full"
          onChange={props.onSearch}
          placeholderLabel={formatMessage({ id: 'api_documentation.search' })}
          value={query.search}
        />
      </div>
      <div className="sw:mt-4 sw:px-1 sw:max-w-[18rem]">
        <Checkbox
          checked={query.internal}
          helpText={formatMessage({ id: 'api_documentation.internal_tooltip' })}
          label={formatMessage({ id: 'api_documentation.show_internal' })}
          onCheck={onToggleInternal}
        />
      </div>
      <div className="sw:flex sw:px-1 sw:items-center sw:mt-2 sw:gap-2">
        <Checkbox
          checked={query.deprecated}
          helpText={
            <DocumentationLink enableOpenInNewTab to={DocLink.DeprecatedFeatures}>
              <FormattedMessage id="api_documentation.show_deprecated.learn_more" />
            </DocumentationLink>
          }
          label={formatMessage({ id: 'api_documentation.show_deprecated' })}
          onCheck={onToggleDeprecated}
        />
      </div>
    </div>
  );
}
