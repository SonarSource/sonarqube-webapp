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

import { useIntl } from 'react-intl';
import { MessageCallout } from '@sonarsource/echoes-react';
import * as React from 'react';
import { isMainBranch } from '~shared/helpers/branch-like';
import { ComponentQualifier } from '~shared/types/component';
import { MeasureEnhanced } from '~shared/types/measures';
import { MetricKey } from '~shared/types/metrics';
import { getBranchLikeDisplayName } from '~sq-server-commons/helpers/branch-like';

import { BranchLike } from '~sq-server-commons/types/branch-like';
import { Component } from '~sq-server-commons/types/types';

interface Props {
  branchLike?: BranchLike;
  component: Component;
  measures?: MeasureEnhanced[];
}

export function NoCodeWarning({ branchLike, component, measures }: Props) {
  const { formatMessage } = useIntl();

  const isApp = component.qualifier === ComponentQualifier.Application;

  /* eslint-disable no-lonely-if */
  // - Is App
  //     - No measures, OR measures, but no projects => empty
  //     - Else => no lines of code
  // - Else
  //   - No measures => empty
  //       - Main branch?
  //       - LLB?
  //       - No branch info?
  //   - Measures, but no ncloc (checked in isEmpty()) => no lines of code
  //       - Main branch?
  //       - LLB?
  //       - No branch info?
  let title = formatMessage({ id: 'overview.project.no_lines_of_code' });
  if (isApp) {
    if (measures?.find((measure) => measure.metric.key === MetricKey.projects) === undefined) {
      title = formatMessage({ id: 'portfolio.app.empty' });
    } else {
      title = formatMessage({ id: 'portfolio.app.no_lines_of_code' });
    }
  } else {
    if (measures === undefined || measures.length === 0) {
      if (isMainBranch(branchLike)) {
        title = formatMessage({ id: 'overview.project.main_branch_empty' });
      } else if (branchLike !== undefined) {
        title = formatMessage(
          { id: 'overview.project.branch_X_empty' },
          { 0: String(getBranchLikeDisplayName(branchLike)) },
          { ignoreTag: true },
        );
      } else {
        title = formatMessage({ id: 'overview.project.empty' });
      }
    } else {
      if (isMainBranch(branchLike)) {
        title = formatMessage({ id: 'overview.project.main_branch_no_lines_of_code' });
      } else if (branchLike !== undefined) {
        title = formatMessage(
          { id: 'overview.project.branch_X_no_lines_of_code' },
          { 0: String(getBranchLikeDisplayName(branchLike)) },
          { ignoreTag: true },
        );
      }
    }
  }
  /* eslint-enable no-lonely-if */

  return <MessageCallout variety="warning">{title}</MessageCallout>;
}

export default React.memo(NoCodeWarning);
