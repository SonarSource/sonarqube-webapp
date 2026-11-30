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

import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { cssVar } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import { uniqueId } from 'lodash';
import React from 'react';
import { BareButton } from '~shared/components/controls/BareButton';
import { OpenCloseIndicator } from './icons/OpenCloseIndicator';

interface AccordionProps {
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
  data?: string;
  header: React.ReactNode;
  onClick: (data?: string) => void;
  open: boolean;
}

export function Accordion(props: AccordionProps) {
  const { ariaLabel, className, open, header, data, onClick } = props;

  const id = React.useMemo(() => uniqueId('accordion-'), []);
  const handleClick = React.useCallback(() => {
    onClick(data);
  }, [onClick, data]);

  return (
    <Container
      className={classNames(className, {
        open,
      })}
      role="listitem"
    >
      <BareButton
        aria-controls={`${id}-panel`}
        aria-expanded={open}
        aria-label={ariaLabel}
        className="sw:flex sw:items-center sw:justify-between sw:p-4 sw:box-border sw:w-full"
        id={`${id}-header`}
        onClick={handleClick}
      >
        {header}
        <OpenCloseIndicator aria-hidden className="sw:ml-2" open={open} />
      </BareButton>
      <div aria-labelledby={`${id}-header`} id={`${id}-panel`} role="region">
        {open && <div className="sw:p-4">{props.children}</div>}
      </div>
    </Container>
  );
}

const accordionStyle = css`
  box-sizing: border-box;
  text-decoration: none;
  outline: none;
  border: ${cssVar('border-width-default')} solid ${cssVar('color-border-bold')};
  color: ${cssVar('color-text-default')};
  background-color: ${cssVar('color-surface-default')};
  transition:
    background-color 0.2s ease,
    outline 0.2s ease;

  & > button {
    font: ${cssVar('typography-text-default-semi-bold')};
  }
  border-radius: ${cssVar('border-radius-400', '0.5rem')};
  overflow: hidden;

  & > button:hover,
  & > button:active {
    color: ${cssVar('color-text-default')};
    background-color: ${cssVar('color-surface-hover')};
  }

  & > button:focus,
  & > button:active {
    color: ${cssVar('color-text-default')};
    outline: 4px solid var(--focus);
  }

  & > button:disabled,
  & > button:disabled:hover {
    color: ${cssVar('color-text-disabled')};
    background-color: ${cssVar('color-surface-disabled')};
    border: ${cssVar('border-width-default')} solid ${cssVar('color-border-disabled')};

    cursor: not-allowed;
  }

  & > svg {
    margin-right: ${cssVar('dimension-space-50', '0.25rem')};
  }
`;

const Container = styled.div`
  ${accordionStyle}
`;
