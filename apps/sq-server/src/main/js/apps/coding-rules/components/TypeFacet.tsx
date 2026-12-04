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
import { FormattedMessage } from 'react-intl';
import * as React from 'react';
import Facet, { BasicProps } from '~sq-server-commons/components/facets/Facet';
import IssueTypeIcon from '~sq-server-commons/components/icon-mappers/IssueTypeIcon';
import { RULE_TYPES } from '~sq-server-commons/helpers/constants';

export default class TypeFacet extends React.PureComponent<BasicProps> {
  renderName = (type: string) => (
    <>
      <IssueTypeIcon className="sw:mr-1" type={type} />
      <FormattedMessage id={['issue.type', type].join('.')} />
    </>
  );

  renderTextName = (type: string) =>
    getIntl().formatMessage({ id: ['issue.type', type].join('.') });

  render() {
    return (
      <Facet
        {...this.props}
        options={RULE_TYPES}
        property="types"
        renderName={this.renderName}
        renderTextName={this.renderTextName}
      />
    );
  }
}
