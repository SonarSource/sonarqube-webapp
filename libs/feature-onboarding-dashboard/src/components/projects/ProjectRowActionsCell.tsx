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
  DropdownMenu,
  DropdownMenuAlign,
  IconMoreVertical,
  Table,
  TableCellJustify,
} from '@sonarsource/echoes-react';
import { useCallback, useState } from 'react';
import { useIntl } from 'react-intl';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { CiConfigurationProjectStatus } from '~shared/types/ci-configuration';
import { OnboardingProject } from '~shared/types/onboarding';
import { OnboardingDashboardAction } from '~shared/types/onboarding-dashboard-telemetry';
import { RowActionKind } from '../../types/types';
import { PermissionGate } from '../journey/PermissionGate';
import { useOnboardingDashboardTracking } from '../telemetry/OnboardingDashboardTelemetry';
import {
  getProjectRowActionLabelKey,
  PERMISSION_REQUIRED_ACTIONS,
  PROJECT_ROW_ACTION_TELEMETRY,
} from './projectRowActions';
import { getCiRequestStatus } from './ciRequestStatus';
import { ProjectsTableColumn } from './ProjectsTableCard';
import { RestoreProjectAccessModal } from './RestoreProjectAccessModal';
import { useProjectRowActionItems } from './useProjectRowActionItems';

/**
 * Header of the actions column. The design leaves it blank, so the label is only exposed to
 * assistive technology. Shared by every project table to keep the column width consistent.
 */
export const PROJECT_ROW_ACTIONS_COLUMN: ProjectsTableColumn = {
  isLabelHidden: true,
  justify: TableCellJustify.End,
  labelKey: 'onboarding_dashboard.projects.col.actions',
  width: 'auto',
};

interface Props {
  /** Where the request that configures the CI of the project stands, when it was looked up. */
  ciStatus?: CiConfigurationProjectStatus;
  project: OnboardingProject;
}

/**
 * Trailing cell of a project row: a "more actions" menu whose entries depend on how far along the
 * onboarding of that project is — see {@link useProjectRowActionItems}.
 *
 * Only "Restore access" needs a confirmation step, so this is where its modal lives; every other
 * entry navigates or fires straight away.
 */
export function ProjectRowActionsCell({ ciStatus, project }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const [isAccessLookupRequested, setIsAccessLookupRequested] = useState(false);
  const [isRestoreAccessModalOpen, setIsRestoreAccessModalOpen] = useState(false);

  // The menu asks who may do what only once somebody reaches for it, so it is ready by the time it
  // opens, and rows nobody interacts with never ask.
  const requestAccessLookup = useCallback(() => {
    setIsAccessLookupRequested(true);
  }, []);

  const openRestoreAccessModal = useCallback(() => {
    setIsRestoreAccessModalOpen(true);
  }, []);

  const closeRestoreAccessModal = useCallback(() => {
    setIsRestoreAccessModalOpen(false);
  }, []);

  const canCreateProjects = useCanCreateProjects();
  const { trackActionSelected } = useOnboardingDashboardTracking();

  const request = getCiRequestStatus(project, ciStatus);
  const items = useProjectRowActionItems(project, {
    ciStatus,
    onRestoreAccess: openRestoreAccessModal,
    // Access only gates "Restore access" and "Configure CI analysis", which the permission filter
    // below drops anyway.
    shouldCheckAccess: isAccessLookupRequested && canCreateProjects,
  });

  // Without the permission, only the entries that need it are dropped — the rest of the menu ("How
  // to run a new scan" and friends) has nothing to do with it and must stay reachable.
  const visibleItems = canCreateProjects
    ? items
    : items.filter((item) => !PERMISSION_REQUIRED_ACTIONS.has(item.action));

  if (items.length === 0) {
    return <Table.Cell />;
  }

  // Actions exist but the permission hides them all: the menu itself becomes the explanation.
  const isMenuEmpty = visibleItems.length === 0;

  const dropdownItems = visibleItems.map((item) => {
    const label = formatMessage({
      id: item.isCheckingAccess
        ? 'onboarding_dashboard.projects.action.checking_access'
        : getProjectRowActionLabelKey(item.action, request),
    });
    const trackItemSelected = () => {
      trackActionSelected(PROJECT_ROW_ACTION_TELEMETRY[item.action], project);
    };

    return item.kind === RowActionKind.Link ? (
      <DropdownMenu.ItemLink
        enableOpenInNewTab={item.isExternal}
        hasExternalIcon={item.isExternal}
        isDisabled={item.isDisabled}
        key={item.action}
        onClick={trackItemSelected}
        to={item.to}
      >
        {label}
      </DropdownMenu.ItemLink>
    ) : (
      <DropdownMenu.ItemButton
        key={item.action}
        onClick={() => {
          trackItemSelected();
          item.onClick();
        }}
      >
        {label}
      </DropdownMenu.ItemButton>
    );
  });

  const triggerButton = (
    <Table.CellButtonIcon
      Icon={IconMoreVertical}
      ariaLabel={formatMessage(
        { id: 'onboarding_dashboard.projects.actions.label' },
        { name: project.name },
      )}
    />
  );

  return (
    <>
      {isMenuEmpty ? (
        <PermissionGate
          action={OnboardingDashboardAction.OpenProjectActions}
          trigger={triggerButton}
        />
      ) : (
        <DropdownMenu
          align={DropdownMenuAlign.End}
          items={dropdownItems}
          onFocus={requestAccessLookup}
          onOpen={requestAccessLookup}
          onPointerEnter={requestAccessLookup}
        >
          {triggerButton}
        </DropdownMenu>
      )}

      {isRestoreAccessModalOpen && (
        <RestoreProjectAccessModal onClose={closeRestoreAccessModal} projectKey={project.key} />
      )}
    </>
  );
}
