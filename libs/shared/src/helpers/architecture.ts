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

export type PerformanceLimits = {
  maxEdgesCount: number;
  maxNodesCount: number;
};

// Default graph-size caps for Discovery (updated in ARCH-3990; original cap analysis in SONARCH-1598).
// Sized from Chromium measurements to keep layout, render, heap, and 60fps pan/zoom responsive on cyclic graphs;
// Cloud can tune higher via the `design-architecture-squad-performance-limits` feature flag.
export const DEFAULT_PERFORMANCE_LIMITS: PerformanceLimits = {
  maxNodesCount: 100_000,
  maxEdgesCount: 250_000,
};

export interface ArchitectureFlags {
  architectureEnterpriseEnabled: boolean;
  designArchitectureSquadExtensionPack: boolean;
  designArchitectureSquadPerformanceLimits: {
    maxEdgesCount: number;
    maxNodesCount: number;
  };
  isCurrentOrganizationMember: boolean;
  isLoading: boolean;
}

export const ARCHITECTURE_MODEL_LOCATION_KEY = 'sonar.architecture.model.location';

/** Where the project's intended architecture is defined. `dynamic` prefers the repository file when it exists. */
export type ArchitectureModelLocation = 'dynamic' | 'file' | 'server';

// The backend has sent both `file` and `FILE`, so the value is matched case-insensitively
export function parseArchitectureModelLocation(value: unknown): ArchitectureModelLocation {
  const location = typeof value === 'string' ? value.toLowerCase() : value;
  return location === 'file' || location === 'server' ? location : 'dynamic';
}
