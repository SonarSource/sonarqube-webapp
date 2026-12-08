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

import { useFlag } from '~adapters/helpers/feature-flags';

/**
 * Whether handing architecture findings to the Remediation Agent is enabled: the selection and the
 * "Assign to Agent" action on the Directives page and on the deviation lists. Backed by the
 * `codenext-bravo-enable-architecture-remediation` flag, which is real LaunchDarkly on SonarQube
 * Cloud and a static default on SonarQube Server.
 */
export function useIsArchitectureRemediationEnabled(): boolean {
  return useFlag('codenextBravoEnableArchitectureRemediation') === true;
}
