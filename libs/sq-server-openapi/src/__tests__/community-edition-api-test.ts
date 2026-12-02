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

import type { InternalAxiosRequestConfig } from 'axios';
import { axiosClientWithResponse } from '~shared/helpers/axios-clients';
import { deleteLicense, getHealth, getLicense } from '../generated';

const adapter = jest.fn((config: InternalAxiosRequestConfig) =>
  Promise.resolve({
    config,
    data: { status: 'GREEN' },
    headers: {},
    status: 200,
    statusText: 'OK',
  }),
);
const originalAdapter = axiosClientWithResponse.defaults.adapter;

beforeEach(() => {
  axiosClientWithResponse.defaults.adapter = adapter;
  adapter.mockClear();
});

afterEach(() => {
  axiosClientWithResponse.defaults.adapter = originalAdapter;
});

it('sends Community operations through the configured Axios client', async () => {
  await expect(getHealth()).resolves.toMatchObject({ data: { status: 'GREEN' } });
  expect(adapter).toHaveBeenCalledWith(
    expect.objectContaining({ method: 'get', url: '/api/v2/system/health' }),
  );
});

it('rejects unavailable operations by default without sending requests', async () => {
  const error = 'is unavailable in SonarQube Community Build';
  await expect(getLicense()).rejects.toThrow(error);
  await expect(deleteLicense()).rejects.toThrow(error);
  expect(adapter).not.toHaveBeenCalled();
});

it('resolves an SDK error when throwOnError is false', async () => {
  const result = await getLicense({ throwOnError: false });
  expect(result).toMatchObject({
    code: 'ERR_NOT_SUPPORT',
    error: {},
  });
  expect(result).toHaveProperty(
    'message',
    'getLicense is unavailable in SonarQube Community Build',
  );
  expect(result.data).toBeUndefined();
  expect(adapter).not.toHaveBeenCalled();
});
