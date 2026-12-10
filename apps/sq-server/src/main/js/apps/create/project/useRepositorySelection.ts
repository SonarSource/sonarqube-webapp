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

import { useCallback, useState } from 'react';

export interface RepositorySelection {
  /** Selects every given key. */
  select: (keys: string[]) => void;
  /** Currently selected keys, restricted to the ones that are selectable. */
  selected: Set<string>;
  /** Toggles a single key. */
  toggle: (key: string) => void;
  /** Unselects every given key. */
  unselect: (keys: string[]) => void;
  /** Unselects everything. */
  unselectAll: () => void;
}

/**
 * Keeps track of the repositories ticked by the user in the multiple import lists.
 *
 * Selected keys that are no longer selectable (e.g. filtered out by a new search, or already
 * imported) are ignored, so that what gets imported always matches what is displayed.
 */
export function useRepositorySelection(selectableKeys: string[]): RepositorySelection {
  const [rawSelected, setRawSelected] = useState<Set<string>>(new Set());

  const selectable = new Set(selectableKeys);
  const selected = new Set([...rawSelected].filter((key) => selectable.has(key)));

  const toggle = useCallback((key: string) => {
    setRawSelected((previous) => {
      const next = new Set(previous);
      if (!next.delete(key)) {
        next.add(key);
      }
      return next;
    });
  }, []);

  const select = useCallback((keys: string[]) => {
    setRawSelected((previous) => new Set([...previous, ...keys]));
  }, []);

  const unselect = useCallback((keys: string[]) => {
    setRawSelected((previous) => new Set([...previous].filter((key) => !keys.includes(key))));
  }, []);

  const unselectAll = useCallback(() => {
    setRawSelected(new Set());
  }, []);

  return { select, selected, toggle, unselect, unselectAll };
}
