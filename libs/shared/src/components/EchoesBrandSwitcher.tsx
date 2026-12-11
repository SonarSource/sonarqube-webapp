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

import sonar27Stylesheet from '@sonarsource/echoes-react/styles/sonar-27.css?url&no-inline';
import { useFlag } from '~adapters/helpers/feature-flags';

export function EchoesBrandSwitcher() {
  const useSonar27 = useFlag('frontEndEngineeringReleaseSonarBrand27');

  // Keep this link after the statically imported Sonar CSS, and remove it when the flag is off.
  return useSonar27 ? (
    <link data-echoes-brand="sonar-27" href={sonar27Stylesheet} rel="stylesheet" />
  ) : null;
}
