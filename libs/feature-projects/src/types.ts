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

export enum CategoryId {
  Gate = 'gate',

  Security = 'security',
  Reliability = 'reliability',
  Maintainability = 'maintainability',
  ScaRating = 'sca_rating',
  SecurityReview = 'security_review',
  Coverage = 'coverage',
  Duplications = 'duplications',
  Size = 'size',

  NewSecurity = 'new_security',
  NewReliability = 'new_reliability',
  NewMaintainability = 'new_maintainability',
  NewScaRating = 'new_sca_rating',
  NewSecurityReview = 'new_security_review',
  NewCoverage = 'new_coverage',
  NewDuplications = 'new_duplications',
  NewLines = 'new_ncloc',

  Languages = 'languages',
  Tags = 'tags',
  Qualifier = 'qualifier',
}

export const CATEGORY_IDS = Object.values(CategoryId);

/**
 * Selected filter values, grouped by category.
 */
export type ProjectsFiltersQuery = Partial<Record<CategoryId, string[]>>;

/**
 * Facet counts, grouped by category, then by value.
 */
export type ProjectsFacets = Partial<Record<CategoryId, Record<string, number>>>;
