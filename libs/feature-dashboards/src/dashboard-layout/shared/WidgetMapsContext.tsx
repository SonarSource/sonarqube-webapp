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

import { createContext, ReactElement, ReactNode, useContext, useMemo } from 'react';
import { WidgetBodyMap, WidgetHeaderMap, WidgetInstance } from '../logic/types';
import { WidgetEditBehaviorMap } from '../../data/widgets';

interface WidgetMapsContextValue<
  WidgetPropMap extends {},
  RenderPropMap extends {} = WidgetPropMap,
> {
  bodyMap: WidgetBodyMap<RenderPropMap>;
  editBehaviorMap: WidgetEditBehaviorMap<WidgetPropMap>;
  headerMap: WidgetHeaderMap<RenderPropMap>;
  transformWidgetForRender: (
    widget: WidgetInstance<WidgetPropMap>,
  ) => WidgetInstance<RenderPropMap>;
}

function identityWidgetTransform<T>(widget: T): T {
  return widget;
}

const WidgetMapsContext = createContext<WidgetMapsContextValue<Record<string, never>> | null>(null);

interface WidgetMapsProviderBaseProps<
  WidgetPropMap extends {},
  RenderPropMap extends {} = WidgetPropMap,
> {
  bodyMap: WidgetBodyMap<RenderPropMap>;
  children: ReactNode;
  editBehaviorMap: WidgetEditBehaviorMap<WidgetPropMap>;
  headerMap: WidgetHeaderMap<RenderPropMap>;
}

type WidgetMapsProviderSameMapProps<WidgetPropMap extends {}> = WidgetMapsProviderBaseProps<
  WidgetPropMap,
  WidgetPropMap
> & {
  transformWidgetForRender?: (
    widget: WidgetInstance<WidgetPropMap>,
  ) => WidgetInstance<WidgetPropMap>;
};

type WidgetMapsProviderTransformedProps<
  WidgetPropMap extends {},
  RenderPropMap extends {},
> = WidgetMapsProviderBaseProps<WidgetPropMap, RenderPropMap> & {
  transformWidgetForRender: (
    widget: WidgetInstance<WidgetPropMap>,
  ) => WidgetInstance<RenderPropMap>;
};

export function WidgetMapsProvider<WidgetPropMap extends {}>(
  props: Readonly<WidgetMapsProviderSameMapProps<WidgetPropMap>>,
): ReactElement;
export function WidgetMapsProvider<WidgetPropMap extends {}, RenderPropMap extends {}>(
  props: Readonly<WidgetMapsProviderTransformedProps<WidgetPropMap, RenderPropMap>>,
): ReactElement;
export function WidgetMapsProvider<
  WidgetPropMap extends {},
  RenderPropMap extends {} = WidgetPropMap,
>({
  bodyMap,
  editBehaviorMap,
  headerMap,
  transformWidgetForRender,
  children,
}: Readonly<
  WidgetMapsProviderBaseProps<WidgetPropMap, RenderPropMap> & {
    transformWidgetForRender?: (
      widget: WidgetInstance<WidgetPropMap>,
    ) => WidgetInstance<RenderPropMap>;
  }
>): ReactElement {
  const resolvedTransform = transformWidgetForRender ?? identityWidgetTransform;
  const value = useMemo(
    () => ({
      bodyMap,
      editBehaviorMap,
      headerMap,
      transformWidgetForRender: resolvedTransform,
    }),
    [bodyMap, editBehaviorMap, headerMap, resolvedTransform],
  );
  return (
    <WidgetMapsContext.Provider
      value={value as unknown as WidgetMapsContextValue<Record<string, never>>}
    >
      {children}
    </WidgetMapsContext.Provider>
  );
}

export function useWidgetMaps<
  WidgetPropMap extends {},
  RenderPropMap extends {} = WidgetPropMap,
>(): WidgetMapsContextValue<WidgetPropMap, RenderPropMap> {
  const context = useContext(WidgetMapsContext);
  if (!context) {
    throw new Error('useWidgetMaps must be used within a WidgetMapsProvider');
  }
  // The context is typed as Record<string, never> because it's a generic context.
  // At runtime, the actual type is determined by the WidgetMapsProvider wrapping this component.
  return context as unknown as WidgetMapsContextValue<WidgetPropMap, RenderPropMap>;
}
