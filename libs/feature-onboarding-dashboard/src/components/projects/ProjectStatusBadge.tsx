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

import {
  Badge,
  Button,
  ButtonVariety,
  IconLinkExternal,
  IconWarning,
  LinkStandalone,
  Popover,
  Text,
  TextSize,
} from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { SharedDocLink, useSharedDocUrl } from '~adapters/helpers/docs';
import {
  getProjectCiConfigurationUrl,
  IS_CI_CONFIGURATION_GUIDE_AVAILABLE,
} from '~adapters/helpers/onboarding-actions';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import DateFromNow from '~shared/components/intl/DateFromNow';
import { CiConfigurationProjectStatus } from '~shared/types/ci-configuration';
import { OnboardingProject } from '~shared/types/onboarding';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { useOnboardingDashboardTracking } from '../telemetry/OnboardingDashboardTelemetry';
import {
  CiRequestPopoverFooter,
  CiRequestStatus,
  getCiRequestPopoverContent,
  getCiRequestStatus,
} from './ciRequestStatus';
import { getOnboardingBadge } from './projectBadges';

const PREFIX = 'onboarding_dashboard.ci_configuration';

interface Props {
  /** Where the request that configures the CI of the project stands, when it was looked up. */
  ciStatus?: CiConfigurationProjectStatus;
  project: OnboardingProject;
}

/**
 * The analysis status of a project. When the request that configures its CI is open, merged or
 * closed, the badge opens a popover that tells where it stands and what to do next; otherwise it
 * is a plain badge.
 */
export function ProjectStatusBadge({ ciStatus, project }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const { labelKey, variety } = getOnboardingBadge(project);
  const request = getCiRequestStatus(project, ciStatus);
  const label = formatMessage({ id: labelKey });

  if (request === undefined) {
    return <Badge variety={variety}>{label}</Badge>;
  }

  return (
    <CiRequestPopover project={project} request={request}>
      <Badge
        IconLeft={IconWarning}
        ariaLabel={formatMessage({ id: `${PREFIX}.status.details` }, { status: label })}
        isIconFilled
        isInteractive
        variety={variety}
      >
        {label}
      </Badge>
    </CiRequestPopover>
  );
}

interface PopoverProps {
  children: React.ReactElement;
  project: OnboardingProject;
  request: CiRequestStatus;
}

function CiRequestPopover({ children, project, request }: Readonly<PopoverProps>) {
  const { formatMessage } = useIntl();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const canCreateProjects = useCanCreateProjects();
  const troubleshootingUrl = useSharedDocUrl(SharedDocLink.CIConfigurationTroubleshooting);

  const { descriptionKey, footer, sinceKey, titleKey } = getCiRequestPopoverContent(request);

  const footers = {
    [CiRequestPopoverFooter.ViewRequest]:
      request.url === undefined ? undefined : (
        <Button
          enableOpenInNewTab
          onClick={() => {
            trackActionSelected(OnboardingDashboardAction.OpenCiConfigurationMergeRequest, project);
          }}
          suffix={<IconLinkExternal />}
          to={request.url}
          variety={ButtonVariety.Default}
        >
          {formatMessage({
            id: `${PREFIX}.item.merge_request${request.requestKind === 'pull_request' ? '.github' : ''}`,
          })}
        </Button>
      ),

    [CiRequestPopoverFooter.Troubleshoot]: IS_CI_CONFIGURATION_GUIDE_AVAILABLE ? (
      <LinkStandalone
        enableOpenInNewTab
        onClick={() => {
          trackActionSelected(
            OnboardingDashboardAction.OpenCiConfigurationTroubleshooting,
            project,
          );
        }}
        to={troubleshootingUrl}
      >
        {formatMessage({ id: `${PREFIX}.status.troubleshoot` })}
      </LinkStandalone>
    ) : undefined,

    [CiRequestPopoverFooter.SetUpCi]: canCreateProjects ? (
      <Button
        enableOpenInNewTab
        onClick={() => {
          trackActionSelected(OnboardingDashboardAction.ConfigureCi, project);
        }}
        suffix={<IconLinkExternal />}
        to={getProjectCiConfigurationUrl(project.key)}
        variety={ButtonVariety.Default}
      >
        {formatMessage({ id: 'onboarding_dashboard.projects.action.set_up_ci_again' })}
      </Button>
    ) : undefined,
  };

  return (
    <Popover
      description={formatMessage({ id: descriptionKey })}
      extraContent={
        request.since === undefined ? undefined : (
          <Text isSubtle size={TextSize.Small}>
            <FormattedMessage
              id={sinceKey}
              values={{ time: <DateFromNow date={request.since} /> }}
            />
          </Text>
        )
      }
      footer={footers[footer]}
      side="top"
      title={formatMessage({ id: titleKey })}
    >
      {children}
    </Popover>
  );
}
