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

import styled from '@emotion/styled';
import {
  cssVar,
  IconCheck,
  Link,
  LinkHighlight,
  LinkStandalone,
  Text,
} from '@sonarsource/echoes-react';
import classNames from 'classnames';
import React from 'react';
import { FormattedMessage } from 'react-intl';
import { Image } from '~shared/components/common/Image';
import { Checkbox } from '~design-system';
import { getProjectOverviewUrl } from '~shared/helpers/urls';

interface AlmRepoItemProps {
  almIconSrc: string;
  almKey: string;
  almUrl?: string;
  hasBorder?: boolean;
  onCheck: (key: string) => void;
  primaryTextNode: React.ReactNode;
  secondaryTextNode?: React.ReactNode;
  selected: boolean;
  sqProjectKey?: string;
}

export default function AlmRepoItem({
  almIconSrc,
  almKey,
  almUrl,
  hasBorder = true,
  onCheck,
  primaryTextNode,
  secondaryTextNode,
  selected,
  sqProjectKey,
}: AlmRepoItemProps) {
  const labelId = `${almKey.toString().replace(/\s/g, '_')}-label`;
  return (
    <RepositoryItem
      aria-labelledby={labelId}
      className={classNames('sw:flex sw:items-center sw:w-full sw:p-4', {
        'sw:rounded-1': hasBorder,
      })}
      hasBorder={hasBorder}
      imported={sqProjectKey !== undefined}
      onClick={() => {
        if (sqProjectKey === undefined) {
          onCheck(almKey);
        }
      }}
      selected={selected}
    >
      <Checkbox
        checked={selected || sqProjectKey !== undefined}
        className="sw:p-1 sw:mr-2"
        disabled={sqProjectKey !== undefined}
        onCheck={() => {
          onCheck(almKey);
        }}
        onClick={(e: React.MouseEvent<HTMLLabelElement>) => {
          e.stopPropagation();
        }}
      />
      <div className="sw:w-[70%] sw:min-w-0 sw:flex sw:mr-1">
        <div className="sw:max-w-full sw:flex sw:items-center" id={labelId}>
          <Image
            alt="" // Should be ignored by screen readers
            className="sw:h-400 sw:w-200 sw:mr-2"
            src={almIconSrc}
          />
          <RepositoryTitle almUrl={almUrl} sqProjectKey={sqProjectKey}>
            {primaryTextNode}
          </RepositoryTitle>
        </div>
        <div className="sw:max-w-full sw:min-w-0 sw:ml-2 sw:flex sw:items-center">
          <Text className="sw:truncate" isSubtle>
            {secondaryTextNode}
          </Text>
        </div>
      </div>
      <div className="sw:ml-2 sw:flex sw:justify-end sw:flex-grow sw:flex-shrink-0 sw:w-abs-150">
        {sqProjectKey ? (
          <div className="sw:flex sw:items-center">
            <IconCheck color="echoes-color-icon-success" />
            <Text className="sw:ml-2">
              <FormattedMessage id="onboarding.create_project.repository_imported" />
            </Text>
          </div>
        ) : null}
      </div>
    </RepositoryItem>
  );
}

interface RepositoryTitleProps {
  almUrl?: string;
  children: React.ReactNode;
  sqProjectKey?: string;
}

/**
 * Imported repositories link to their project overview, the other ones link to the repository on
 * the DevOps platform when its URL is known.
 */
function RepositoryTitle({ almUrl, children, sqProjectKey }: Readonly<RepositoryTitleProps>) {
  if (sqProjectKey) {
    return (
      <LinkStandalone
        className="sw:truncate sw:font-semibold"
        highlight={LinkHighlight.Default}
        to={getProjectOverviewUrl(sqProjectKey)}
      >
        {children}
      </LinkStandalone>
    );
  }

  if (almUrl === undefined) {
    return (
      <Text className="sw:truncate" isHighlighted>
        {children}
      </Text>
    );
  }

  return (
    <Link
      className="sw:truncate sw:font-semibold"
      enableOpenInNewTab
      highlight={LinkHighlight.Default}
      onClick={(e) => {
        e.stopPropagation();
      }}
      to={almUrl}
    >
      {children}
    </Link>
  );
}

function getBorderStyle({ hasBorder, selected }: { hasBorder: boolean; selected?: boolean }) {
  if (!hasBorder) {
    return `
      border-bottom: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};

      &:last-child {
        border-bottom: none;
      }
    `;
  }

  const borderColor = selected
    ? cssVar('color-border-accent-default')
    : cssVar('color-border-weak');

  return `border: ${cssVar('border-width-default')} solid ${borderColor};`;
}

const RepositoryItem = styled.li<{ hasBorder: boolean; imported?: boolean; selected?: boolean }>`
  box-sizing: border-box;
  cursor: ${({ imported }) => imported && 'default'};

  ${getBorderStyle}
`;
