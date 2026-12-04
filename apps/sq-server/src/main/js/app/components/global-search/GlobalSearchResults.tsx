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

import * as React from 'react';
import { useIntl, FormattedMessage } from 'react-intl';
import { ItemDivider, ItemHeader } from '~design-system';

import GlobalSearchShowMore from './GlobalSearchShowMore';
import { ComponentResult, More, Results, sortQualifiers } from './utils';

export interface Props {
  loading: boolean;
  loadingMore?: string;
  more: More;
  onMoreClick: (qualifier: string) => void;
  query: string;
  renderNoResults: () => React.ReactElement<any>;
  renderResult: (component: ComponentResult) => React.ReactNode;
  results: Results;
  selected?: string;
}

export default function GlobalSearchResults(props: Props): React.ReactElement<Props> {
  const intl = useIntl();
  const { formatMessage } = intl;
  const qualifiers = Object.keys(props.results);
  const renderedComponents: React.ReactNode[] = [];
  const allowMore = props.query.length !== 1;

  sortQualifiers(qualifiers).forEach((qualifier) => {
    const components = props.results[qualifier];

    if (components?.length) {
      const more = props.more[qualifier];

      renderedComponents.push(
        <li key={`group-${qualifier}`}>
          <ul
            aria-labelledby={formatMessage({ id: ['qualifiers', qualifier].join('.') })}
            key={`header-${qualifier}`}
          >
            <ItemHeader>
              <p id={formatMessage({ id: ['qualifiers', qualifier].join('.') })}>
                <FormattedMessage id={['qualifiers', qualifier].join('.')} />
              </p>
            </ItemHeader>
            {components.map((component) => props.renderResult(component))}
            {more !== undefined && more > 0 && (
              <GlobalSearchShowMore
                allowMore={allowMore}
                key={`more-${qualifier}`}
                loadingMore={props.loadingMore}
                onMoreClick={props.onMoreClick}
                qualifier={qualifier}
                selected={props.selected === `qualifier###${qualifier}`}
              />
            )}
            <ItemDivider />
          </ul>
        </li>,
      );
    }
  });

  const resultCount = Object.values(props.results).reduce(
    (acc, components) => acc + (components?.length ?? 0),
    0,
  );

  return (
    <>
      <output aria-busy={props.loading || Boolean(props.loadingMore)}>
        {renderedComponents.length === 0 && props.renderNoResults()}
        {renderedComponents.length > 0 && (
          <span className="sw:sr-only">
            {formatMessage({ id: 'results_shown_x' }, { count: resultCount })}
          </span>
        )}
      </output>
      {renderedComponents.length > 0 && renderedComponents}
    </>
  );
}
