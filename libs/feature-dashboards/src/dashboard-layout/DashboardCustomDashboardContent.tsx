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

import { Dashboard } from './Dashboard';
import { EmptyDashboard } from './EmptyDashboard';
import type {
  DashboardInstance,
  WidgetBodyMap,
  WidgetHeaderMap,
  WidgetInstance,
} from './logic/types';
import type { WidgetEditBehaviorMap } from '../data/widgets';

interface Props<
  WidgetPropMap extends Record<string, {}>,
  RenderPropMap extends Record<string, {}> = WidgetPropMap,
> {
  autoScrollToNewSection?: boolean;
  bodyMap: WidgetBodyMap<RenderPropMap>;
  canEdit: boolean;
  restoreDrilldownScroll?: boolean;
  dashboard: DashboardInstance<WidgetPropMap>;
  emptyDashboardButtonLabelKey: string;
  emptyDashboardEditDocumentationUrl: string;
  emptyDashboardViewDocumentationUrl: string;
  editBehaviorMap: WidgetEditBehaviorMap<WidgetPropMap>;
  headerMap: WidgetHeaderMap<RenderPropMap>;
  isEditing: boolean;
  isEmptyDashboard: (dashboard: DashboardInstance<WidgetPropMap>) => boolean;
  onAddWidgetToSection: (index: number) => void;
  onDashboardChange: (dashboard: DashboardInstance<WidgetPropMap>) => void;
  onWidgetEdit: (index: number, widget: WidgetInstance<WidgetPropMap>) => void;
  setIsEditing: (editing: boolean) => void;
  transformWidgetForRender: (
    widget: WidgetInstance<WidgetPropMap>,
  ) => WidgetInstance<RenderPropMap>;
}

export function DashboardCustomDashboardContent<
  WidgetPropMap extends Record<string, {}>,
  RenderPropMap extends Record<string, {}> = WidgetPropMap,
>({
  autoScrollToNewSection,
  bodyMap,
  canEdit,
  restoreDrilldownScroll,
  dashboard,
  emptyDashboardButtonLabelKey,
  emptyDashboardEditDocumentationUrl,
  emptyDashboardViewDocumentationUrl,
  editBehaviorMap,
  headerMap,
  isEditing,
  isEmptyDashboard,
  onAddWidgetToSection,
  onDashboardChange,
  onWidgetEdit,
  setIsEditing,
  transformWidgetForRender,
}: Readonly<Props<WidgetPropMap, RenderPropMap>>) {
  if (isEmptyDashboard(dashboard) && !isEditing) {
    return (
      <EmptyDashboard
        canEdit={canEdit}
        editDescriptionDocUrl={emptyDashboardEditDocumentationUrl}
        editModeButtonLabelKey={emptyDashboardButtonLabelKey}
        isEditing={isEditing}
        nonEditDescriptionDocUrl={emptyDashboardViewDocumentationUrl}
        setIsEditing={setIsEditing}
      />
    );
  }

  return (
    <Dashboard
      autoScrollToNewSection={autoScrollToNewSection}
      bodyMap={bodyMap}
      dashboard={dashboard}
      editBehaviorMap={editBehaviorMap}
      headerMap={headerMap}
      isEditing={isEditing}
      onAddWidgetToSection={onAddWidgetToSection}
      onDashboardChange={onDashboardChange}
      onWidgetEdit={onWidgetEdit}
      restoreDrilldownScroll={restoreDrilldownScroll}
      transformWidgetForRender={transformWidgetForRender}
      width={12}
    />
  );
}
