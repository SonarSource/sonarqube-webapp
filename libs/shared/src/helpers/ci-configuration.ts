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

import { CiConfigurationRunCounts, CiConfigurationRunStatus } from '../types/ci-configuration';

export const CI_CONFIGURATION_POLL_INTERVAL_MS = 2000;

/** Most projects the status lookup accepts in one request. */
export const CI_CONFIGURATION_STATUS_MAX_PROJECTS = 100;

const ACTIONS_SECRET_NAME = /^[A-Z_]\w*$/i;
const RESERVED_ACTIONS_SECRET_PREFIX = /^GITHUB_/i;

/** What GitHub accepts as the name of an Actions secret, as the server checks it before a run. */
export function isValidCiActionsSecretName(name: string) {
  return ACTIONS_SECRET_NAME.test(name) && !RESERVED_ACTIONS_SECRET_PREFIX.test(name);
}

const TERMINAL_RUN_STATUSES: ReadonlySet<CiConfigurationRunStatus> = new Set([
  CiConfigurationRunStatus.Cancelled,
  CiConfigurationRunStatus.Completed,
  CiConfigurationRunStatus.Failed,
]);

export function isTerminalCiConfigurationRunStatus(status: CiConfigurationRunStatus) {
  return TERMINAL_RUN_STATUSES.has(status);
}

/** Items that reached an outcome, i.e. everything that is not waiting for or in a worker. */
export function getCiConfigurationProcessedCount({
  queued,
  running,
  total,
}: CiConfigurationRunCounts) {
  return Math.max(total - queued - running, 0);
}
