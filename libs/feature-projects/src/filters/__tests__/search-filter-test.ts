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

import { MetricKey } from '~shared/types/metrics';
import { CategoryId } from '../../types';
import { buildSearchProjectsData, convertFiltersToSearchConditions } from '../search-filter';

const METRICS = {
  [CategoryId.Coverage]: MetricKey.coverage,
  [CategoryId.Gate]: MetricKey.alert_status,
  [CategoryId.Languages]: 'languages',
  [CategoryId.NewLines]: MetricKey.new_ncloc,
  [CategoryId.Reliability]: MetricKey.reliability_rating,
};

it('should use an equality for a single value and IN for multiple values', () => {
  expect(
    convertFiltersToSearchConditions(
      {
        [CategoryId.Gate]: ['OK'],
        [CategoryId.Languages]: ['java', 'js'],
        [CategoryId.Reliability]: ['1', '3'],
      },
      METRICS,
    ),
  ).toEqual(['alert_status = OK', 'languages IN (java, js)', 'reliability_rating IN (1, 3)']);
});

it('should convert a single range bucket into bounds', () => {
  expect(
    convertFiltersToSearchConditions({ [CategoryId.Coverage]: ['70.0-80.0'] }, METRICS),
  ).toEqual(['coverage >= 70.0 and coverage < 80.0']);
  expect(convertFiltersToSearchConditions({ [CategoryId.Coverage]: ['*-30.0'] }, METRICS)).toEqual([
    'coverage < 30.0',
  ]);
  expect(
    convertFiltersToSearchConditions({ [CategoryId.NewLines]: ['500000.0-*'] }, METRICS),
  ).toEqual(['new_ncloc >= 500000.0']);
  expect(convertFiltersToSearchConditions({ [CategoryId.Coverage]: ['NO_DATA'] }, METRICS)).toEqual(
    ['coverage = NO_DATA'],
  );
});

it('should send multiple range buckets as IN', () => {
  expect(
    convertFiltersToSearchConditions({ [CategoryId.Coverage]: ['*-30.0', 'NO_DATA'] }, METRICS),
  ).toEqual(['coverage IN (*-30.0, NO_DATA)']);
});

it('should ignore empty categories and categories without metric', () => {
  expect(
    convertFiltersToSearchConditions(
      { [CategoryId.Gate]: [], [CategoryId.Tags]: ['backend'] },
      METRICS,
    ),
  ).toEqual([]);
});

describe('buildSearchProjectsData', () => {
  const config = {
    facets: [MetricKey.alert_status, 'languages'],
    metricByProperty: { ...METRICS, search: 'query' },
    sortOptions: [],
  };

  it('should build the default request data', () => {
    expect(buildSearchProjectsData({ config, isFavorite: false, query: {} })).toEqual({
      f: 'analysisDate,leakPeriodDate',
      facets: 'alert_status,languages',
      ps: 50,
    });
  });

  it('should combine favorites, filters and search', () => {
    expect(
      buildSearchProjectsData({
        config,
        isFavorite: true,
        query: { gate: 'OK', languages: 'java,js', search: 'foo' },
      }),
    ).toMatchObject({
      filter: 'isFavorite and alert_status = OK and languages IN (java, js) and query = "foo"',
    });
  });

  it('should ignore an empty search', () => {
    expect(
      buildSearchProjectsData({ config, isFavorite: false, query: { search: '' } }),
    ).not.toHaveProperty('filter');
  });

  it('should convert the sort', () => {
    expect(
      buildSearchProjectsData({ config, isFavorite: false, query: { sort: 'gate' } }),
    ).toMatchObject({ s: MetricKey.alert_status });
    expect(
      buildSearchProjectsData({ config, isFavorite: false, query: { sort: '-gate' } }),
    ).toMatchObject({ s: MetricKey.alert_status, asc: false });

    const unmapped = buildSearchProjectsData({
      config,
      isFavorite: false,
      query: { sort: 'name' },
    });
    expect(unmapped).not.toHaveProperty('s');
    expect(unmapped).not.toHaveProperty('asc');

    const unmappedDescending = buildSearchProjectsData({
      config,
      isFavorite: false,
      query: { sort: '-name' },
    });
    expect(unmappedDescending).not.toHaveProperty('s');
    expect(unmappedDescending).toMatchObject({ asc: false });
  });

  it('should let the product override the request data', () => {
    expect(
      buildSearchProjectsData({
        config: { ...config, requestData: { f: 'organizations', organization: 'foo' } },
        isFavorite: false,
        query: {},
      }),
    ).toMatchObject({ f: 'organizations', organization: 'foo' });
  });
});
