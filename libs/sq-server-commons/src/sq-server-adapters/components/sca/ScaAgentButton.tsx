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

/**
 * No-op on SonarQube Server. The SCA agent button is a Cloud-only feature.
 *
 * Props mirror the cloud adapter: { risk: ReleaseRiskBase; branch?: BranchData; checkFixabilityOnLoad?: boolean; triggerSource: ScaAgentTriggerSource }
 * Cannot import from feature-sca here due to circular dependency.
 */
export default function ScaAgentButton(
  _props: Readonly<{
    branch?: unknown;
    checkFixabilityOnLoad?: boolean;
    risk: unknown;
    triggerSource: unknown;
  }>,
) {
  return null;
}
