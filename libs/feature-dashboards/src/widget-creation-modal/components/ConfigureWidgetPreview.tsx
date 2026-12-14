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

import { cssVar, Text, TextSize } from '@sonarsource/echoes-react';
import { FormattedMessage } from 'react-intl';
import {
  createWidgetElement,
  WidgetBodyMap,
  WidgetHeaderMap,
} from '../../dashboard-layout/logic/types';
import { GRID_CONSTANTS } from '../../dashboard-layout/ReadonlyDashboard/constants';
import {
  migrateWidgetPropsV0ToV1,
  type WidgetPropsEntryV0,
  type WidgetPropsEntryV1,
} from '../../data/schema/migrations/v0-to-v1';
import type { CompleteWidgetConfig } from '../../data/widgets';
import type { ProjectDashboardWidgetV1PropMap } from '../../types/dashboard-widget';

interface ConfigureWidgetPreviewProps {
  bodyMap: WidgetBodyMap<ProjectDashboardWidgetV1PropMap>;
  completeConfig: CompleteWidgetConfig | null;
  headerMap: WidgetHeaderMap<ProjectDashboardWidgetV1PropMap>;
  retireHotspotWidgets: boolean;
}

function resolvePreviewWidget(
  config: CompleteWidgetConfig,
  retireHotspotWidgets: boolean,
): WidgetPropsEntryV1 {
  const { widgetType, ...props } = config;
  const entry = { props, type: widgetType } as WidgetPropsEntryV0;
  return retireHotspotWidgets
    ? migrateWidgetPropsV0ToV1(entry)
    : (entry as unknown as WidgetPropsEntryV1);
}

/**
 * Live preview pane for the configure-widget modal (project + portfolio dashboards).
 * Migrates V0 modal configs in memory to V1 before rendering through the V1 widget maps.
 */
export function ConfigureWidgetPreview({
  bodyMap,
  headerMap,
  completeConfig,
  retireHotspotWidgets,
}: Readonly<ConfigureWidgetPreviewProps>) {
  const previewWidget =
    completeConfig === null ? null : resolvePreviewWidget(completeConfig, retireHotspotWidgets);

  return (
    <div
      className="sw:basis-[60%] sw:flex-[3] sw:min-h-0 sw:min-w-0 sw:flex sw:flex-col sw:flex-shrink-0"
      data-testid="widget-preview-pane"
    >
      <div
        style={{
          backgroundColor: cssVar('color-surface-default'),
          border: `${cssVar('border-width-default')} solid ${cssVar('color-border-weaker')}`,
          borderRadius: GRID_CONSTANTS.BORDER_RADIUS,
          padding: GRID_CONSTANTS.PADDING,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '100%',
          minHeight: '400px',
        }}
      >
        {previewWidget === null ? (
          <div
            className="sw:flex sw:flex-1 sw:items-center sw:justify-center"
            style={{
              border: `${cssVar('border-width-default')} dashed ${cssVar('color-border-weaker')}`,
              borderRadius: GRID_CONSTANTS.BORDER_RADIUS,
            }}
          >
            <div className="sw:text-center">
              <Text isSubtle size={TextSize.Small}>
                <FormattedMessage id="dashboard.add_widget_modal.preview.placeholder" />
              </Text>
            </div>
          </div>
        ) : (
          <>
            <div
              className="sw:w-full"
              style={{
                alignItems: 'flex-start',
                display: 'flex',
                flexShrink: 0,
                marginBottom: cssVar('dimension-space-100'),
              }}
            >
              {createWidgetElement(headerMap, previewWidget.type, previewWidget.props)}
            </div>

            <div
              className="sw:flex sw:flex-1 sw:min-h-0 sw:flex-col sw:justify-center"
              data-testid="widget-preview-body"
              onClickCapture={(event) => {
                // Allow hover interactions (tooltips) in preview, but block click actions/navigation.
                event.preventDefault();
                event.stopPropagation();
              }}
              style={{ overflow: 'hidden' }}
            >
              {createWidgetElement(bodyMap, previewWidget.type, previewWidget.props)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
