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

import { ComponentQualifier } from '~shared/types/component';
import { CategoryId } from '../../types';
import { parseFiltersQuery, serializeFiltersQuery } from '../query';

describe('parseFiltersQuery', () => {
  it('should parse multiple values per category', () => {
    expect(
      parseFiltersQuery({
        coverage: 'NO_DATA,70.0-80.0',
        reliability: '3,1',
        tags: 'backend,legacy',
      }),
    ).toEqual({
      [CategoryId.Coverage]: ['70.0-80.0', 'NO_DATA'],
      [CategoryId.Reliability]: ['1', '3'],
      [CategoryId.Tags]: ['backend', 'legacy'],
    });
  });

  it('should only keep the first valid value of single value categories', () => {
    expect(
      parseFiltersQuery({
        gate: 'FOO,ERROR,OK',
        qualifier: `${ComponentQualifier.Application},${ComponentQualifier.Project}`,
      }),
    ).toEqual({
      [CategoryId.Gate]: ['ERROR'],
      [CategoryId.Qualifier]: [ComponentQualifier.Application],
    });
  });

  it('should drop invalid values, duplicates and unknown parameters', () => {
    expect(
      parseFiltersQuery({
        coverage: '1',
        languages: 'js,,js',
        qualifier: 'TRK,FOO',
        reliability: '0,6,2,2',
        search: 'foo',
        security: '',
        sort: 'name',
      }),
    ).toEqual({
      [CategoryId.Languages]: ['js'],
      [CategoryId.Qualifier]: [ComponentQualifier.Project],
      [CategoryId.Reliability]: ['2'],
    });
  });
});

describe('serializeFiltersQuery', () => {
  it('should join values and unset empty categories', () => {
    expect(
      serializeFiltersQuery({
        [CategoryId.Gate]: [],
        [CategoryId.Reliability]: ['1', '3'],
        [CategoryId.Tags]: ['backend'],
      }),
    ).toEqual({
      gate: undefined,
      reliability: '1,3',
      tags: 'backend',
    });
  });

  it('should round trip with parseFiltersQuery', () => {
    const query = {
      [CategoryId.NewCoverage]: ['*-30.0', 'NO_DATA'],
      [CategoryId.NewLines]: ['1000.0-10000.0'],
    };

    expect(parseFiltersQuery(serializeFiltersQuery(query))).toEqual(query);
  });
});
