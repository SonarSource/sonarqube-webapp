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

import { Heading, Link, LinkHighlight, Text, TextSize } from '@sonarsource/echoes-react';
import { SizeIndicator } from '~design-system';
import { ComponentQualifier } from '~shared/types/component';
import { Measure } from '~shared/types/measures';
import { MetricKey, MetricType } from '~shared/types/metrics';

import { localizeMetric } from '~sq-server-commons/helpers/measures';
import { getComponentDrilldownUrl } from '~sq-server-commons/helpers/urls';
import { formatMeasure } from '~adapters/helpers/measures';
import { Component } from '~sq-server-commons/types/types';

import { FormattedMessage, useIntl } from 'react-intl';

interface MetaSizeProps {
  component: Component;
  measures: Measure[];
}

export default function MetaSize({ component, measures }: MetaSizeProps) {
  const { formatMessage } = useIntl();

  const isApp = component.qualifier === ComponentQualifier.Application;
  const ncloc = measures.find((measure) => measure.metric === MetricKey.ncloc);
  const projects = isApp
    ? measures.find((measure) => measure.metric === MetricKey.projects)
    : undefined;
  const url = getComponentDrilldownUrl({
    componentKey: component.key,
    metric: MetricKey.ncloc,
    listView: true,
  });

  return (
    <>
      <div className="sw:mb-2 sw:flex sw:items-baseline">
        <Heading as="h3">{localizeMetric(MetricKey.ncloc)}</Heading>
        <span className="sw:ml-1">
          (<FormattedMessage id="project.info.main_branch" />)
        </span>
      </div>
      <div className="sw:flex sw:items-center">
        {ncloc?.value ? (
          <>
            <Text size={TextSize.Large}>
              <Link
                aria-label={formatMessage(
                  { id: 'project.info.see_more_info_on_x_locs' },
                  { 0: String(ncloc.value) },
                  { ignoreTag: true },
                )}
                highlight={LinkHighlight.Default}
                to={url}
              >
                {formatMeasure(ncloc.value, MetricType.ShortInteger)}
              </Link>
            </Text>

            <span className="sw:ml-2">
              <SizeIndicator size="xs" value={Number(ncloc.value)} />
            </span>
          </>
        ) : (
          <span>0</span>
        )}

        {isApp && (
          <span className="sw:inline-flex sw:items-center sw:ml-10">
            {projects ? (
              <Text size={TextSize.Large}>
                <Link highlight={LinkHighlight.Default} to={url}>
                  {formatMeasure(projects.value, MetricType.ShortInteger)}
                </Link>
              </Text>
            ) : (
              <span>0</span>
            )}
            <Text className="sw:ml-1" isSubtle>
              <FormattedMessage id="metric.projects.name" />
            </Text>
          </span>
        )}
      </div>
    </>
  );
}
