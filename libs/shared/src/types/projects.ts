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

import { RequestData } from './request';

/**
 * Product-specific inputs needed to build a projects search request, provided by the adapters.
 */
export interface ProjectsSearchConfig {
  /**
   * Facet metric keys to request for the current view.
   */
  facets: string[];
  /**
   * Maps filter categories, `search` and sort properties to the backend metric keys.
   */
  metricByProperty: Record<string, string | undefined>;
  /**
   * Sort properties available for the current view.
   */
  sortOptions: string[];
  /**
   * Additional request parameters (e.g. the organization), overriding the defaults.
   */
  requestData?: RequestData;
}
