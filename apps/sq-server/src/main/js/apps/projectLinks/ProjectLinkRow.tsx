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
import {
  ButtonIcon,
  ButtonSize,
  ButtonVariety,
  IconDelete,
  Link,
  Text,
} from '@sonarsource/echoes-react';
import * as React from 'react';
import { ActionCell, ContentCell, TableRow } from '~design-system';
import ConfirmButton from '~sq-server-commons/components/controls/ConfirmButton';

import { getLinkName, isProvided } from '~sq-server-commons/helpers/projectLinks';
import { ProjectLink } from '~sq-server-commons/types/types';
import isValidUri from '~sq-server-commons/utils/isValidUri';

interface Props {
  link: ProjectLink;
  onDelete: (linkId: string) => Promise<void>;
}

export default class LinkRow extends React.PureComponent<Props> {
  renderNameForProvided = (link: ProjectLink) => {
    return (
      <div>
        <div>
          <span>{getLinkName(link)}</span>
        </div>
        <Text className="sw:mt-1" isSubtle>
          <span>{`sonar.links.${link.type}`}</span>
        </Text>
      </div>
    );
  };

  renderDeleteButton = (link: ProjectLink) => {
    if (isProvided(link)) {
      return null;
    }

    return (
      <ConfirmButton
        confirmButtonText={getIntl().formatMessage({ id: 'delete' })}
        confirmData={link.id}
        isDestructive
        modalBody={getIntl().formatMessage(
          { id: 'project_links.are_you_sure_to_delete_x_link' },
          { 0: String(link.name ?? '') },
          { ignoreTag: true },
        )}
        modalHeader={getIntl().formatMessage({ id: 'project_links.delete_project_link' })}
        onConfirm={this.props.onDelete}
      >
        {({ onClick }) => (
          <ButtonIcon
            Icon={IconDelete}
            ariaLabel={getIntl().formatMessage(
              { id: 'project_links.delete_x_link' },
              { 0: String(link.name ?? '') },
              { ignoreTag: true },
            )}
            onClick={onClick}
            size={ButtonSize.Medium}
            variety={ButtonVariety.DangerGhost}
          />
        )}
      </ConfirmButton>
    );
  };

  render() {
    const { link } = this.props;

    return (
      <TableRow data-name={link.name}>
        <ContentCell>
          {isProvided(link) ? (
            this.renderNameForProvided(link)
          ) : (
            <div>
              <span>{link.name}</span>
            </div>
          )}
        </ContentCell>
        <ContentCell className="sw:break-all">
          {isValidUri(link.url) ? (
            <Link enableOpenInNewTab to={link.url}>
              {link.url}
            </Link>
          ) : (
            link.url
          )}
        </ContentCell>
        <ActionCell>{this.renderDeleteButton(link)}</ActionCell>
      </TableRow>
    );
  }
}
