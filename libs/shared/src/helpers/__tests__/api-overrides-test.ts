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

import type { QueryClient } from '@tanstack/react-query';
import { subscribeApiOverridesInvalidation } from '../api-overrides';

function createMockQueryClient() {
  const invalidateQueries = jest.fn().mockResolvedValue(undefined);
  return {
    invalidateQueries,
    client: { invalidateQueries } as unknown as QueryClient,
  };
}

describe('subscribeApiOverridesInvalidation', () => {
  it('invalidates only specified queryKeys on api-overrides:changed', () => {
    const { client, invalidateQueries } = createMockQueryClient();

    const unsubscribe = subscribeApiOverridesInvalidation(client);
    window.dispatchEvent(
      new CustomEvent('api-overrides:changed', {
        detail: { queryKeys: [['detection-agent-jobs'], ['projectBinding']] },
      }),
    );

    expect(invalidateQueries).toHaveBeenCalledTimes(2);
    expect(invalidateQueries).toHaveBeenNthCalledWith(1, { queryKey: ['detection-agent-jobs'] });
    expect(invalidateQueries).toHaveBeenNthCalledWith(2, { queryKey: ['projectBinding'] });

    unsubscribe?.();
    invalidateQueries.mockClear();

    window.dispatchEvent(
      new CustomEvent('api-overrides:changed', {
        detail: { queryKeys: [['detection-agent-jobs']] },
      }),
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('invalidates all queries when queryKeys is null and ignores missing detail', () => {
    const { client, invalidateQueries } = createMockQueryClient();

    const unsubscribe = subscribeApiOverridesInvalidation(client);
    window.dispatchEvent(new CustomEvent('api-overrides:changed', { detail: { queryKeys: null } }));
    window.dispatchEvent(new CustomEvent('api-overrides:changed', { detail: {} }));

    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).toHaveBeenCalledWith();

    unsubscribe?.();
  });
});
