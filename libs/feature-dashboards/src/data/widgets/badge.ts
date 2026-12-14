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

import { CodeScope } from '~shared/types/dashboard-history';
import { ratingBadgePropsSchemaV0, type RatingBadgePropsV0 } from '../schema/v0/widgets';
import {
  createDashboardWidgetSpec,
  type DashboardWidgetSpec,
  type WidgetEditBehavior,
} from './shared';

const key = 'ratingBadge' as const;

export type Props = RatingBadgePropsV0;

const editBehavior: WidgetEditBehavior<RatingBadgePropsV0> = {
  defaultProps: { showBreakdown: false, scope: CodeScope.Overall },
  defaultSize: { width: 3, height: 4 },
  minSize: { width: 3, height: 4 },
  maxSize: { width: 4, height: 6 },
};

export const spec: DashboardWidgetSpec<typeof key, RatingBadgePropsV0> = createDashboardWidgetSpec(
  key,
  ratingBadgePropsSchemaV0,
  editBehavior,
);
