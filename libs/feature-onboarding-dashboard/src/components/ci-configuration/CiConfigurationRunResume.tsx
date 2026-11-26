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

import { CiConfigurationRunModal } from './CiConfigurationRunModal';
import { useCiConfigurationCapabilities } from './useCiConfigurationCapabilities';
import { useCiConfigurationRunParam } from './useCiConfigurationRunParam';

/**
 * Opens the run view of the run named in the URL: right after a run is started, and again when the
 * page is reloaded. Renders nothing while the server cannot run CI configurations.
 */
export function CiConfigurationRunResume() {
  const { runs } = useCiConfigurationCapabilities();

  return runs ? <CiConfigurationRunFromUrl /> : null;
}

function CiConfigurationRunFromUrl() {
  const { closeRun, runId } = useCiConfigurationRunParam();

  return runId === undefined ? null : <CiConfigurationRunModal onClose={closeRun} runId={runId} />;
}
