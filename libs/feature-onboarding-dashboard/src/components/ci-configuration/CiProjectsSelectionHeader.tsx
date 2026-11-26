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
import { CiSelectionContext, getCiSelectableProjects } from './ciConfigurationEligibility';

interface Props {
  context: CiSelectionContext;
  isSelected: (project: OnboardingProject) => boolean;
  onCheck: (projects: OnboardingProject[], isSelected: boolean) => void;
  projects: OnboardingProject[];
}

/**
 * "Select all" of the projects on the current page. Only the projects that can be configured count,
 * and only those of one platform: the one of the selection, or of the first eligible project of the
 * page. The box is checked once all of them are selected, and indeterminate while some are.
 */
export function CiProjectsSelectionHeader({
  context,
  isSelected,
  onCheck,
  projects,
}: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const selectable = getCiSelectableProjects(projects, context);
  const selectedCount = selectable.filter(isSelected).length;
  const areAllSelected = selectable.length > 0 && selectedCount === selectable.length;

  return (
    <Table.ColumnHeaderCellCheckbox
      ariaLabel={formatMessage({
        id: 'onboarding_dashboard.ci_configuration.selection.select_page',
      })}
      cellClassName="sw:sticky sw:top-0 sw:z-normal"
      checked={areAllSelected || (selectedCount > 0 ? 'indeterminate' : false)}
      isDisabled={selectable.length === 0}
      onCheck={(checked) => {
        onCheck(selectable, checked === true);
      }}
    />
  );
}
