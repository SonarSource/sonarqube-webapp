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

import styled from '@emotion/styled';
import { MessageCallout, Spinner } from '@sonarsource/echoes-react';
import * as React from 'react';
import { Navigate } from 'react-router';
import { useProjectBranchesQuery } from '~adapters/queries/branch';
import { useLocation } from '~shared/components/hoc/withRouter';
import { isBranch, isMainBranch } from '~shared/helpers/branch-like';
import { ComponentQualifier } from '~shared/types/component';
import { getScannableProjects } from '~sq-server-commons/api/components';
import withCurrentUserContext from '~sq-server-commons/context/current-user/withCurrentUserContext';
import { getBranchLikeDisplayName } from '~sq-server-commons/helpers/branch-like';

import { getProjectTutorialLocation } from '~sq-server-commons/helpers/urls';
import { hasGlobalPermission } from '~sq-server-commons/helpers/users';
import { useTaskForComponentQuery } from '~sq-server-commons/queries/component';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { BranchLike } from '~sq-server-commons/types/branch-like';
import { Permissions } from '~sq-server-commons/types/permissions';
import { TaskTypes } from '~sq-server-commons/types/tasks';
import { Component } from '~sq-server-commons/types/types';
import { CurrentUser, isLoggedIn } from '~sq-server-commons/types/users';

import { FormattedMessage, useIntl } from 'react-intl';

export interface EmptyOverviewProps {
  branchLike?: BranchLike;
  component: Component;
  currentUser: CurrentUser;
}

export function EmptyOverview(props: Readonly<EmptyOverviewProps>) {
  const { formatMessage } = useIntl();

  const { branchLike, component, currentUser } = props;
  const {
    query: { id: urlComponentKey },
  } = useLocation();

  const { data: branchLikes = [] } = useProjectBranchesQuery(component);

  const [currentUserCanScanProject, setCurrentUserCanScanProject] = React.useState(
    hasGlobalPermission(currentUser, Permissions.Scan),
  );

  const { data: analysisTasks, isLoading } = useTaskForComponentQuery(component);

  const hasQueuedAnalyses = analysisTasks?.queue.some((task) => task.type === TaskTypes.Report);

  let permissionInSyncFor: AlmKeys.GitHub | AlmKeys.GitLab = AlmKeys.GitHub;

  const hasPermissionSyncInProgess = analysisTasks?.queue.some((task) => {
    if (task.type === TaskTypes.GitlabProjectPermissionsProvisioning) {
      permissionInSyncFor = AlmKeys.GitLab;
      return true;
    }
    return task.type === TaskTypes.GithubProjectPermissionsProvisioning;
  });

  React.useEffect(() => {
    if (currentUserCanScanProject || !isLoggedIn(currentUser)) {
      return;
    }

    getScannableProjects()
      .then(({ projects }) => {
        setCurrentUserCanScanProject(projects.find((p) => p.key === component.key) !== undefined);
      })
      .catch(() => {});
  }, [component.key, currentUser, currentUserCanScanProject]);

  if (isLoading) {
    return <Spinner />;
  }

  if (component.qualifier === ComponentQualifier.Application) {
    return (
      <MessageCallout variety="warning">
        <FormattedMessage id="provisioning.no_analysis.application" />
      </MessageCallout>
    );
  } else if (!isBranch(branchLike)) {
    return null;
  }

  const hasBranches = branchLikes.length > 1;

  const hasBadBranchConfig =
    branchLikes.length > 2 ||
    (branchLikes.length === 2 && branchLikes.some((branch) => isBranch(branch)));

  if (hasPermissionSyncInProgess) {
    return (
      <SynchInProgress>
        <Spinner className="sw:mr-2" />
        <FormattedMessage
          id="provisioning.permission_synch_in_progress"
          ignoreTag
          values={{ 0: String(formatMessage({ id: ['alm', permissionInSyncFor].join('.') })) }}
        />
      </SynchInProgress>
    );
  }

  const showTutorial =
    currentUserCanScanProject && isMainBranch(branchLike) && !hasBranches && !hasQueuedAnalyses;

  if (showTutorial && isLoggedIn(currentUser) && component.key === urlComponentKey) {
    return <Navigate replace to={getProjectTutorialLocation(component.key)} />;
  }

  let warning;

  if (isLoggedIn(currentUser) && isMainBranch(branchLike) && hasBranches && hasBadBranchConfig) {
    warning = formatMessage(
      { id: 'provisioning.no_analysis_on_main_branch.bad_configuration' },
      {
        0: String(getBranchLikeDisplayName(branchLike)),
        1: String(formatMessage({ id: 'branches.main_branch' })),
      },
      { ignoreTag: true },
    );
  } else {
    warning = formatMessage(
      { id: 'provisioning.no_analysis_on_main_branch' },
      { 0: String(getBranchLikeDisplayName(branchLike)) },
      { ignoreTag: true },
    );
  }

  return <MessageCallout variety="warning">{warning}</MessageCallout>;
}

export default withCurrentUserContext(EmptyOverview);

const SynchInProgress = styled.div`
  height: 50vh;
  display: flex;
  justify-content: center;
  align-items: center;
`;
