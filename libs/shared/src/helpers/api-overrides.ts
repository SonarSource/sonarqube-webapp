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

export function subscribeApiOverridesInvalidation(
  queryClient: QueryClient,
): (() => void) | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  const onChanged = (event: Event) => {
    const queryKeys = (event as CustomEvent<{ queryKeys?: unknown[][] | null }>).detail?.queryKeys;
    if (queryKeys === null) {
      void queryClient.invalidateQueries();
    } else if (Array.isArray(queryKeys)) {
      for (const queryKey of queryKeys) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }
  };

  window.addEventListener('api-overrides:changed', onChanged);
  return () => {
    window.removeEventListener('api-overrides:changed', onChanged);
  };
}
