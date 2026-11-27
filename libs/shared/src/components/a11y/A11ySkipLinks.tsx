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
import { cssVar } from '@sonarsource/echoes-react';
import { A11yContext } from './A11yContext';

export function A11ySkipLinks() {
  return (
    <A11yContext.Consumer>
      {({ links }) =>
        links.map((link) => (
          <StyledLink
            className="a11y-skip-link js-a11y-skip-link sw:z-tooltip"
            href={`#a11y_target__${link.key}`}
            key={link.key}
          >
            {link.label}
          </StyledLink>
        ))
      }
    </A11yContext.Consumer>
  );
}

const StyledLink = styled.a`
  border: 0;
  font: ${cssVar('typography-text-large-regular')};
  height: 0;
  left: -9999px;
  padding: ${cssVar('dimension-space-100')};
  position: absolute;
  text-align: center;
  top: -9999px;
  width: 0;

  &:focus {
    background-color: ${cssVar('color-roles-support-black')};
    color: ${cssVar('color-roles-support-white')};
    height: auto;
    left: ${cssVar('dimension-space-50')};
    text-decoration: underline;
    top: ${cssVar('dimension-space-50')};
    width: auto;
  }

  &:focus-visible {
    outline: ${cssVar('focus-border-width-default')} solid ${cssVar('color-focus-default')};
    outline-offset: 0;
  }
`;
