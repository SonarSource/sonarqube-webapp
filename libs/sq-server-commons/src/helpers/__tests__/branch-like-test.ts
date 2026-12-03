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

import { isSameBranchLike, sortBranches } from '../branch-like';
import { mockBranch, mockMainBranch, mockPullRequest } from '../mocks/branch-like';

describe('#sortBranches', () => {
  it('should sort branches correctly', () => {
    const main = mockMainBranch();
    const foo = mockBranch({ name: 'shortFoo' });
    const bar = mockBranch({ name: 'shortBar' });
    const pre = mockBranch({ name: 'shortPre' });
    const baz = mockBranch({ name: 'longBaz' });
    const qux = mockBranch({ name: 'longQux' });
    const qwe = mockBranch({ name: 'longQwe' });
    const branchList = [foo, baz, pre, qux, main, qwe, bar];

    const sortedBrancList = sortBranches(branchList);

    expect(sortedBrancList).toEqual([main, baz, qux, qwe, bar, foo, pre]);
  });
});

describe('#isSameBranchLike', () => {
  it('compares different kinds', () => {
    const main = mockMainBranch();
    const foo = mockBranch({ name: 'foo' });
    const foo1 = mockBranch({ name: 'foo-1' });
    const pr = mockPullRequest();
    expect(isSameBranchLike(main, pr)).toBe(false);
    expect(isSameBranchLike(main, foo1)).toBe(false);
    expect(isSameBranchLike(main, foo)).toBe(false);
    expect(isSameBranchLike(pr, foo1)).toBe(false);
    expect(isSameBranchLike(pr, foo)).toBe(false);
    expect(isSameBranchLike(foo1, foo)).toBe(false);
  });

  it('compares pull requests', () => {
    expect(
      isSameBranchLike(mockPullRequest({ key: '1234' }), mockPullRequest({ key: '1234' })),
    ).toBe(true);
    expect(
      isSameBranchLike(mockPullRequest({ key: '1234' }), mockPullRequest({ key: '5678' })),
    ).toBe(false);
  });

  it('compares branches', () => {
    expect(isSameBranchLike(mockBranch({ name: 'foo' }), mockBranch({ name: 'foo' }))).toBe(true);
    expect(isSameBranchLike(mockBranch({ name: 'foo' }), mockBranch({ name: 'foo' }))).toBe(true);
    expect(isSameBranchLike(mockBranch({ name: 'foo' }), mockBranch({ name: 'bar' }))).toBe(false);
    expect(isSameBranchLike(mockBranch({ name: 'foo' }), mockBranch({ name: 'bar' }))).toBe(false);
  });
});
