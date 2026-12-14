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

import { Heading, HeadingSize, LinkStandalone, Text, ToggleTip } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { SharedDocLink, useSharedDocUrl } from '~adapters/helpers/docs';
import { getDashboardLocalizedMetricName } from '~adapters/helpers/l10n';
import { WidgetFilterLine } from '../../dashboard-layout/shared/WidgetFilterLine';
import { WidgetHeaderTitle } from '../../dashboard-layout/shared/WidgetHeaderTitle';
import { useOptionalWidgetInstanceContext } from '../../dashboard-layout/shared/WidgetInstanceContext';
import type { WidgetPropsEntryV0 } from '../../data/schema/migrations/v0-to-v1';
import { WidgetDeprecationId, type DeprecatedWidgetProps } from '../../data/schema/v1';
import { formatDeprecatedHotspotTitle } from './deprecatedHotspotTitle';

const deprecations = {
  [WidgetDeprecationId.SecurityHotspots]: {
    heading: 'dashboard.widget.hotspots_removed.title',
    description: 'dashboard.widget.hotspots_removed.description',
    docLink: SharedDocLink.SecurityHotspotsDeprecation,
  },
} satisfies Record<
  WidgetDeprecationId,
  { heading: string; description: string; docLink: SharedDocLink }
>;

export interface DeprecatedWidgetHeaderProps extends DeprecatedWidgetProps {
  isPortfolioDashboard?: boolean;
  isStandardMode?: boolean;
}

export function DeprecatedWidgetHeader({
  isPortfolioDashboard = false,
  isStandardMode = false,
  originalWidget,
  scope,
}: Readonly<DeprecatedWidgetHeaderProps>) {
  const { formatMessage } = useIntl();
  const title = formatDeprecatedHotspotTitle(originalWidget as WidgetPropsEntryV0, {
    formatMessage,
    getLocalizedMetricName: getDashboardLocalizedMetricName,
    isStandardMode,
    layoutDomain: isPortfolioDashboard ? 'portfolio' : 'project',
  });
  return (
    <div className="sw:flex sw:min-w-0 sw:flex-col sw:gap-1">
      <WidgetHeaderTitle title={title} />
      <WidgetFilterLine segments={[formatMessage({ id: `dashboard_widget.codescope.${scope}` })]} />
    </div>
  );
}

export function PortfolioDeprecatedWidgetHeader(props: Readonly<DeprecatedWidgetHeaderProps>) {
  return <DeprecatedWidgetHeader {...props} isPortfolioDashboard />;
}

export function DeprecatedWidget({ deprecationId }: Readonly<DeprecatedWidgetProps>) {
  const content = deprecations[deprecationId];
  const documentationUrl = useSharedDocUrl(content.docLink);
  const widgetInstance = useOptionalWidgetInstanceContext();
  const isCompact = widgetInstance !== null && widgetInstance.dimensions.height <= 2;

  return (
    <div className="sw:flex sw:min-h-0 sw:flex-col sw:items-center sw:gap-1.5 sw:text-center">
      <div className="sw:flex sw:items-center sw:justify-center sw:gap-1">
        <Heading as="h4" hasMarginBottom={false} size={HeadingSize.ExtraSmall}>
          <FormattedMessage id={content.heading} />
        </Heading>
        <ToggleTip
          description={<FormattedMessage id={content.description} />}
          footer={
            <LinkStandalone enableOpenInNewTab to={documentationUrl}>
              <FormattedMessage id="dashboard.widget.deprecated.documentation" />
            </LinkStandalone>
          }
        />
      </div>
      {!isCompact && (
        <Text className="sw:max-w-64" isSubtle={false} size="small">
          <FormattedMessage id="dashboard.widget.deprecated.message" />
        </Text>
      )}
    </div>
  );
}
