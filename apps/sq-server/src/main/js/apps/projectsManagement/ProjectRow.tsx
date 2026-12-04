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

import { Checkbox, LinkHighlight, LinkStandalone, Text } from '@sonarsource/echoes-react';
import { ActionCell, Badge, ContentCell, TableRow } from '~design-system';
import DateFormatter from '~shared/components/intl/DateFormatter';
import { ComponentQualifier } from '~shared/types/component';
import { Project } from '~sq-server-commons/api/project-management';
import PrivacyBadgeContainer from '~sq-server-commons/components/common/PrivacyBadgeContainer';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';

import { getComponentOverviewUrl } from '~sq-server-commons/helpers/urls';
import { useGithubProvisioningEnabledQuery } from '~sq-server-commons/queries/identity-provider/github';
import { useGitLabProvisioningEnabledQuery } from '~sq-server-commons/queries/identity-provider/gitlab';
import { LoggedInUser } from '~sq-server-commons/types/users';
import ProjectRowActions from './ProjectRowActions';

import { FormattedMessage, useIntl } from 'react-intl';

interface Props {
  currentUser: Pick<LoggedInUser, 'login'>;
  onProjectCheck: (project: Project, checked: boolean) => void;
  project: Project;
  selected: boolean;
}

export default function ProjectRow(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { currentUser, project, selected } = props;
  const { data: githubProvisioningEnabled } = useGithubProvisioningEnabledQuery();
  const { data: gitlabProvisioningEnabled } = useGitLabProvisioningEnabledQuery();

  const handleProjectCheck = (checked: boolean) => {
    props.onProjectCheck(project, checked);
  };

  return (
    <TableRow data-project-key={project.key}>
      <ContentCell>
        <Checkbox
          ariaLabel={formatMessage(
            { id: 'projects_management.select_project' },
            { 0: String(project.name) },
            { ignoreTag: true },
          )}
          checked={selected}
          onCheck={handleProjectCheck}
        />
      </ContentCell>
      <ContentCell className="it__project-row-text-cell">
        <LinkStandalone
          highlight={LinkHighlight.CurrentColor}
          to={getComponentOverviewUrl(project.key, project.qualifier)}
        >
          <Tooltip content={project.name} side="left">
            <span>{project.name}</span>
          </Tooltip>
        </LinkStandalone>
        {project.qualifier === ComponentQualifier.Project &&
          (githubProvisioningEnabled || gitlabProvisioningEnabled) &&
          !project.managed && (
            <Badge className="sw:ml-1">
              <FormattedMessage id="local" />
            </Badge>
          )}
      </ContentCell>
      <ContentCell>
        <PrivacyBadgeContainer qualifier={project.qualifier} visibility={project.visibility} />
      </ContentCell>
      <ContentCell className="it__project-row-text-cell">
        <Tooltip content={project.key} side="left">
          <Text isSubtle>{project.key}</Text>
        </Tooltip>
      </ContentCell>
      <ContentCell>
        {project.lastAnalysisDate ? (
          <DateFormatter date={project.lastAnalysisDate} />
        ) : (
          <Text isSubtle>—</Text>
        )}
      </ContentCell>
      <ActionCell>
        <ProjectRowActions currentUser={currentUser} project={project} />
      </ActionCell>
    </TableRow>
  );
}
