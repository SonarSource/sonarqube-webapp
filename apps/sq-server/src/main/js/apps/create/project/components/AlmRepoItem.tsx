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
  Button,
  cssVar,
  Link,
  LinkHighlight,
  LinkStandalone,
  Text,
  IconCheck,
} from '@sonarsource/echoes-react';
import classNames from 'classnames';
import React from 'react';
import { FormattedMessage } from 'react-intl';
import { Image } from '~shared/components/common/Image';
import { Checkbox } from '~design-system';
import { getProjectOverviewUrl } from '~shared/helpers/urls';

type AlmRepoItemProps = {
  almIconSrc: string;
  almKey: string;
  almUrl?: string;
  almUrlText?: string;
  hasBorder?: boolean;
  primaryTextNode: React.ReactNode;
  secondaryTextNode?: React.ReactNode;
  sqProjectKey?: string;
} & (
  | {
      multiple: true;
      onCheck: (key: string) => void;
      onImport?: never;
      selected: boolean;
    }
  | {
      multiple?: false;
      onCheck?: never;
      onImport: (key: string) => void;
      selected?: never;
    }
);

export default function AlmRepoItem({
  almIconSrc,
  almKey,
  almUrl,
  almUrlText,
  hasBorder = true,
  multiple,
  onCheck,
  onImport,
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
        'sw:py-4': multiple || sqProjectKey !== undefined,
        'sw:py-2': !multiple && sqProjectKey === undefined,
      })}
      hasBorder={hasBorder}
      imported={sqProjectKey !== undefined}
      onClick={() => multiple && sqProjectKey === undefined && onCheck(almKey)}
      selected={selected}
    >
      {multiple && (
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
      )}
      <div className="sw:w-[70%] sw:min-w-0 sw:flex sw:mr-1">
        <div className="sw:max-w-full sw:flex sw:items-center" id={labelId}>
          <Image
            alt="" // Should be ignored by screen readers
            className="sw:h-400 sw:w-200 sw:mr-2"
            src={almIconSrc}
          />
          {sqProjectKey ? (
            <LinkStandalone
              className="sw:truncate sw:font-semibold"
              highlight={LinkHighlight.Default}
              to={getProjectOverviewUrl(sqProjectKey)}
            >
              {primaryTextNode}
            </LinkStandalone>
          ) : (
            <Text className="sw:truncate" isHighlighted>
              {primaryTextNode}
            </Text>
          )}
        </div>
        <div className="sw:max-w-full sw:min-w-0 sw:ml-2 sw:flex sw:items-center">
          <Text className="sw:truncate" isSubtle>
            {secondaryTextNode}
          </Text>
        </div>
      </div>
      {almUrl !== undefined && (
        <div className="sw:flex sw:items-center sw:flex-shrink-0 sw:ml-2">
          <Link
            className="sw:typo-semibold"
            enableOpenInNewTab
            onClick={(e) => {
              e.stopPropagation();
            }}
            to={almUrl}
          >
            {almUrlText ?? almUrl}
          </Link>
        </div>
      )}
      <div className="sw:ml-2 sw:flex sw:justify-end sw:flex-grow sw:flex-shrink-0 sw:w-abs-150">
        {sqProjectKey ? (
          <div className="sw:flex sw:items-center">
            <IconCheck color="echoes-color-icon-success" />
            <Text className="sw:ml-2">
              <FormattedMessage id="onboarding.create_project.repository_imported" />
            </Text>
          </div>
        ) : (
          <>
            {!multiple && (
              <Button
                onClick={() => {
                  onImport(almKey);
                }}
              >
                <FormattedMessage id="onboarding.create_project.import" />
              </Button>
            )}
          </>
        )}
      </div>
    </RepositoryItem>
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
