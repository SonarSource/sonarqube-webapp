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

import { Badge, Table, TableCellJustify, Text } from '@sonarsource/echoes-react';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { ANALYSIS_MODE_FILTER_OPTIONS } from '~adapters/helpers/onboarding-actions';
import DateFormatter from '~shared/components/intl/DateFormatter';
import { isDefined } from '~shared/helpers/types';
import { AnalysisModeFilterValue, ANY_PROJECTS_FILTER } from '~shared/types/onboarding';
import { OnboardingDashboardFilter } from '~shared/types/onboarding-dashboard-telemetry';
import {
  PROJECT_HEALTH_FEATURE_ENABLED,
  SCAN_STATUS_FILTER_OPTIONS,
  ScanStatusFilterValue,
} from '../../../types/types';
import {
  useCiConfigurationProjectStatus,
  wrapPageWithCiConfigurationStatus,
} from '../../ci-configuration/CiConfigurationStatusProvider';
import { ALL_PROJECTS_PAGE_SIZE, NO_DATA } from '../../dashboardConstants';
import { GateStatusBadge } from '../../projects/GateStatusBadge';
import { getAnalysisModeBadge } from '../../projects/projectBadges';
import {
  PROJECT_ROW_ACTIONS_COLUMN,
  ProjectRowActionsCell,
} from '../../projects/ProjectRowActionsCell';
import { ProjectStatusBadge } from '../../projects/ProjectStatusBadge';
import { ProjectsFilterSelect } from '../../projects/ProjectsFilterSelect';
import {
  ProjectsTableCard,
  ProjectsTableColumn,
  ProjectsTableRowProps,
} from '../../projects/ProjectsTableCard';
import { RepositoryCell } from '../../projects/RepositoryCell';

/**
 * The gate-status column is only included once `PROJECT_HEALTH_FEATURE_ENABLED` is flipped — the
 * backend doesn't serve gate status on `/onboarding/projects` yet.
 */
const COLUMNS: ProjectsTableColumn[] = [
  { labelKey: 'onboarding_dashboard.projects.col.repository' },
  { className: 'sw:justify-center', labelKey: 'onboarding_dashboard.projects.col.onboarding' },
  { className: 'sw:justify-center', labelKey: 'onboarding_dashboard.projects.col.analysis_mode' },
  { justify: TableCellJustify.Start, labelKey: 'onboarding_dashboard.stale.col.last_scan' },
  ...(PROJECT_HEALTH_FEATURE_ENABLED
    ? [
        {
          className: 'sw:justify-center',
          labelKey: 'onboarding_dashboard.projects.col.gate_status',
        },
      ]
    : []),
  PROJECT_ROW_ACTIONS_COLUMN,
];

/**
 * "All projects" table of the redesigned onboarding journey: search, the scan status and analysis
 * mode filter dropdowns, and the columns the design calls for.
 */
export function AllProjectsCard() {
  const [scanStatus, setScanStatus] = useState<ScanStatusFilterValue>(ANY_PROJECTS_FILTER);
  const [analysisMode, setAnalysisMode] = useState<AnalysisModeFilterValue>(ANY_PROJECTS_FILTER);

  return (
    <ProjectsTableCard
      columns={COLUMNS}
      descriptionKey="onboarding_dashboard.projects.description"
      filters={{
        scanStatus: scanStatus === ANY_PROJECTS_FILTER ? undefined : scanStatus,
        analysisMode: analysisMode === ANY_PROJECTS_FILTER ? undefined : analysisMode,
      }}
      loadingMessageKey="onboarding_dashboard.projects.loading"
      pageSize={ALL_PROJECTS_PAGE_SIZE}
      renderRow={(project) => <ProjectRow key={project.key} project={project} />}
      searchPlaceholderKey="onboarding_dashboard.projects.search"
      titleKey="onboarding_dashboard.projects.title"
      toolbarControls={
        <>
          <ProjectsFilterSelect
            filter={OnboardingDashboardFilter.ScanStatus}
            id="onboarding-projects-scan-status-filter"
            labelKey="onboarding_dashboard.projects.filter.scan_status.label"
            onChange={setScanStatus}
            options={SCAN_STATUS_FILTER_OPTIONS}
            value={scanStatus}
          />

          <ProjectsFilterSelect
            filter={OnboardingDashboardFilter.AnalysisMode}
            id="onboarding-projects-analysis-mode-filter"
            labelKey="onboarding_dashboard.projects.filter.analysis_mode.label"
            onChange={setAnalysisMode}
            options={ANALYSIS_MODE_FILTER_OPTIONS}
            value={analysisMode}
          />
        </>
      }
      wrapPage={wrapPageWithCiConfigurationStatus}
    />
  );
}

function ProjectRow({ project }: Readonly<ProjectsTableRowProps>) {
  const { formatMessage } = useIntl();
  const { alm, name, path, key } = project;

  const ciStatus = useCiConfigurationProjectStatus(key);
  const analysisBadge = getAnalysisModeBadge(project);

  return (
    <Table.Row>
      <Table.Cell className="sw:justify-start">
        <RepositoryCell alm={alm} name={name} projectKey={key} subtitle={path} />
      </Table.Cell>

      <Table.Cell>
        <ProjectStatusBadge ciStatus={ciStatus} project={project} />
      </Table.Cell>

      <Table.Cell>
        {analysisBadge === undefined ? (
          NO_DATA
        ) : (
          <Badge variety={analysisBadge.variety}>
            {formatMessage({ id: analysisBadge.labelKey })}
          </Badge>
        )}
      </Table.Cell>

      <Table.Cell className="sw:justify-start">
        {isDefined(project.lastScan) ? (
          <DateFormatter date={project.lastScan} />
        ) : (
          <Text>{NO_DATA}</Text>
        )}
      </Table.Cell>

      {PROJECT_HEALTH_FEATURE_ENABLED && (
        <Table.Cell>
          <GateStatusBadge status={project.gateStatus} />
        </Table.Cell>
      )}

      <ProjectRowActionsCell ciStatus={ciStatus} project={project} />
    </Table.Row>
  );
}
