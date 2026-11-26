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

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

const CI_CONFIGURATION_RUN_SEARCH_PARAM = 'ciRun';

/**
 * The run being followed, kept in the URL so that reloading the page or sharing the link brings the
 * run view back. Only the run identifier goes there, never anything about its credentials.
 */
export function useCiConfigurationRunParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const runId = searchParams.get(CI_CONFIGURATION_RUN_SEARCH_PARAM) ?? undefined;

  const openRun = useCallback(
    (id: string) => {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set(CI_CONFIGURATION_RUN_SEARCH_PARAM, id);

        return next;
      });
    },
    [setSearchParams],
  );

  const closeRun = useCallback(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete(CI_CONFIGURATION_RUN_SEARCH_PARAM);

        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  return { closeRun, openRun, runId };
}
