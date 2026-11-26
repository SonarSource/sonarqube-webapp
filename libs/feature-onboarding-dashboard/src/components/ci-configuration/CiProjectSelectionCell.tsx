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

import { Table } from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { OnboardingProject } from '~shared/types/onboarding';
import {
  CiSelectionContext,
  getCiSelectionBlockedMessageKey,
  getCiSelectionBlockedReason,
} from './ciConfigurationEligibility';

interface Props {
  context: CiSelectionContext;
  isSelected: boolean;
  onCheck: (isSelected: boolean) => void;
  project: OnboardingProject;
}

/**
 * Checkbox of a project row; a project that cannot be configured is disabled, and says why. A
 * selected project stays enabled, even when it became blocked since, so that it can always be
 * unchecked.
 */
export function CiProjectSelectionCell({ context, isSelected, onCheck, project }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const blockedReason = getCiSelectionBlockedReason(project, context);

  return (
    <Table.CellCheckbox
      ariaLabel={formatMessage(
        { id: 'onboarding_dashboard.ci_configuration.selection.select_project' },
        { name: project.name },
      )}
      checked={isSelected}
      isDisabled={!isSelected && blockedReason !== undefined}
      onCheck={(checked) => {
        onCheck(checked === true);
      }}
      title={
        blockedReason === undefined
          ? undefined
          : formatMessage({ id: getCiSelectionBlockedMessageKey(blockedReason, context) })
      }
    />
  );
}
