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

import { renderWithContext } from '../../../helpers/test-utils';
import { hasIssueBadges, IssueBadges } from '../IssueBadges';

describe('hasIssueBadges', () => {
  it('is false when the rule is not prioritized', () => {
    expect(hasIssueBadges({ prioritizedRule: false })).toBe(false);
    expect(hasIssueBadges({})).toBe(false);
  });

  it('is true when the rule is prioritized', () => {
    expect(hasIssueBadges({ prioritizedRule: true })).toBe(true);
  });
});

describe('IssueBadges', () => {
  it('renders nothing when the rule is not prioritized', () => {
    const { container } = renderWithContext(<IssueBadges issue={{ prioritizedRule: false }} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders the prioritized badge', () => {
    const { container } = renderWithContext(<IssueBadges issue={{ prioritizedRule: true }} />);

    expect(container).toHaveTextContent('prioritized');
  });
});
