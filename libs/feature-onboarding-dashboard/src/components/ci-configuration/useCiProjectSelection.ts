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

import { useCallback, useMemo, useState } from 'react';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import { OnboardingProject } from '~shared/types/onboarding';
import { CiSelectionContext, getCiProvider, isCiSelectable } from './ciConfigurationEligibility';

/**
 * Keys of the projects picked for a CI configuration run. The selection outlives paging and
 * filtering, only ever holds projects that can be configured, and only ever holds projects of one
 * platform: the first project picked decides which, and the projects of the other one are refused
 * until the selection is emptied.
 */
export function useCiProjectSelection(offeredProviders: readonly CiConfigurationProvider[]) {
  const [selection, setSelection] = useState<ReadonlyMap<string, CiConfigurationProvider>>(
    new Map(),
  );

  const setSelected = useCallback(
    (projects: readonly OnboardingProject[], isSelected: boolean) => {
      setSelection((previous) => {
        const next = new Map(previous);

        for (const project of projects) {
          const provider = getCiProvider(project);

          if (!isSelected) {
            next.delete(project.key);
          } else if (
            provider !== undefined &&
            isCiSelectable(project, {
              offeredProviders,
              selectedProvider: next.values().next().value,
            })
          ) {
            next.set(project.key, provider);
          }
        }

        return next;
      });
    },
    [offeredProviders],
  );

  const clear = useCallback(() => {
    setSelection(new Map());
  }, []);

  return useMemo(() => {
    const selectedProvider = selection.values().next().value;
    const context: CiSelectionContext = { offeredProviders, selectedProvider };

    return {
      clear,
      context,
      isSelected: (project: OnboardingProject) => selection.has(project.key),
      selectedKeys: [...selection.keys()],
      selectedProvider,
      setSelected,
    };
  }, [clear, offeredProviders, selection, setSelected]);
}
