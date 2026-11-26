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
import {
  BadgeVariety,
  Button,
  ButtonVariety,
  cssVar,
  LinkStandalone,
  Modal,
  ModalSize,
  SearchInputWidth,
  Table,
  TableCellJustify,
  Text,
  TextSize,
} from '@sonarsource/echoes-react';
import { PropsWithChildren, ReactNode, useCallback, useState } from 'react';
import { useIntl } from 'react-intl';
import { SharedDocLink, useSharedDocUrl } from '~adapters/helpers/docs';
import { ANALYSIS_MODE_FILTER_OPTIONS } from '~adapters/helpers/onboarding-actions';
import DateFormatter from '~shared/components/intl/DateFormatter';
import { isDefined } from '~shared/helpers/types';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  AnalysisModeFilterValue,
  ANY_PROJECTS_FILTER,
  OnboardingProject,
} from '~shared/types/onboarding';
import {
  OnboardingDashboardAction,
  OnboardingDashboardFilter,
  OnboardingDashboardSurface,
} from '~shared/types/onboarding-dashboard-telemetry';
import { SCAN_STATUS_FILTER_OPTIONS, ScanStatusFilterValue } from '../../../types/types';
import { CiConfigurationActiveRunNotice } from '../../ci-configuration/CiConfigurationActiveRunNotice';
import {
  useCiConfigurationProjectStatus,
  wrapPageWithCiConfigurationStatus,
} from '../../ci-configuration/CiConfigurationStatusProvider';
import { CiProjectSelectionCell } from '../../ci-configuration/CiProjectSelectionCell';
import { CiProjectsSelectionHeader } from '../../ci-configuration/CiProjectsSelectionHeader';
import { ConfigureCiModal } from '../../ci-configuration/ConfigureCiModal';
import { useCiConfigurationAvailability } from '../../ci-configuration/useCiConfigurationAvailability';
import { useCiConfigurationRunParam } from '../../ci-configuration/useCiConfigurationRunParam';
import { useCiProjectSelection } from '../../ci-configuration/useCiProjectSelection';
import { NO_DATA } from '../../dashboardConstants';
import { getAnalysisModeBadge } from '../../projects/projectBadges';
import {
  PROJECT_ROW_ACTIONS_COLUMN,
  ProjectRowActionsCell,
} from '../../projects/ProjectRowActionsCell';
import { ProjectStatusBadge } from '../../projects/ProjectStatusBadge';
import { ProjectsFilterSelect } from '../../projects/ProjectsFilterSelect';
import {
  ProjectsTable,
  ProjectsTableColumn,
  ProjectsTableFilters,
} from '../../projects/ProjectsTable';
import { RepositoryCell } from '../../projects/RepositoryCell';
import {
  OnboardingDashboardSurfaceProvider,
  useOnboardingDashboardTracking,
} from '../../telemetry/OnboardingDashboardTelemetry';

const PAGE_SIZE = 10;

const COLUMNS: ProjectsTableColumn[] = [
  { labelKey: 'onboarding_dashboard.projects.col.project' },
  { justify: TableCellJustify.Center, labelKey: 'onboarding_dashboard.projects.col.onboarding' },
  { justify: TableCellJustify.Center, labelKey: 'onboarding_dashboard.projects.col.analysis_mode' },
  { justify: TableCellJustify.Start, labelKey: 'onboarding_dashboard.stale.col.last_scan' },
  PROJECT_ROW_ACTIONS_COLUMN,
];

interface Props {
  defaultScanStatus?: ScanStatusFilterValue;
}

export function ConfigureProjectsModal({
  defaultScanStatus,
  children,
}: Readonly<PropsWithChildren<Props>>) {
  const { formatMessage } = useIntl();

  const [scanStatus, setScanStatus] = useState<ScanStatusFilterValue>(
    defaultScanStatus ?? ANY_PROJECTS_FILTER,
  );
  const [analysisMode, setAnalysisMode] = useState<AnalysisModeFilterValue>(ANY_PROJECTS_FILTER);

  const configurationDocUrl = useSharedDocUrl(SharedDocLink.CIAnalysisSetup);

  const title = formatMessage({ id: 'onboarding_dashboard.journey.analyze.modal.title' });

  const resetFilters = useCallback(() => {
    setScanStatus(defaultScanStatus ?? ANY_PROJECTS_FILTER);
    setAnalysisMode(ANY_PROJECTS_FILTER);
  }, [setScanStatus, setAnalysisMode, defaultScanStatus]);

  return (
    <TopAnchoredModal
      content={
        <OnboardingDashboardSurfaceProvider
          surface={OnboardingDashboardSurface.ConfigureProjectsModal}
        >
          <ConfigureProjectsContent
            ariaLabel={title}
            filters={{
              scanStatus: scanStatus === ANY_PROJECTS_FILTER ? undefined : scanStatus,
              analysisMode: analysisMode === ANY_PROJECTS_FILTER ? undefined : analysisMode,
            }}
            toolbarControls={
              <>
                <ProjectsFilterSelect
                  filter={OnboardingDashboardFilter.ScanStatus}
                  id="configure-projects-scan-status-filter"
                  labelKey="onboarding_dashboard.projects.filter.scan_status.label"
                  onChange={setScanStatus}
                  options={SCAN_STATUS_FILTER_OPTIONS}
                  value={scanStatus}
                />
                <ProjectsFilterSelect
                  filter={OnboardingDashboardFilter.AnalysisMode}
                  id="configure-projects-analysis-mode-filter"
                  labelKey="onboarding_dashboard.projects.filter.analysis_mode.label"
                  onChange={setAnalysisMode}
                  options={ANALYSIS_MODE_FILTER_OPTIONS}
                  value={analysisMode}
                />
              </>
            }
          />
        </OnboardingDashboardSurfaceProvider>
      }
      description={formatMessage({
        id: 'onboarding_dashboard.journey.analyze.modal.description',
      })}
      footerLink={
        <LinkStandalone enableOpenInNewTab to={configurationDocUrl}>
          {formatMessage({ id: 'onboarding_dashboard.journey.analyze.modal.how_to_configure' })}
        </LinkStandalone>
      }
      onClose={resetFilters}
      secondaryButton={<Button>{formatMessage({ id: 'close' })}</Button>}
      size={ModalSize.Wide}
      title={title}
    >
      {children}
    </TopAnchoredModal>
  );
}

interface ContentProps {
  ariaLabel: string;
  filters: ProjectsTableFilters;
  toolbarControls: ReactNode;
}

/**
 * The projects table, plus — where the product can configure CI for many projects at once — the
 * selection of projects to configure and the way into that flow. Mounted only while the modal is
 * open, so nothing here is fetched or kept before then.
 */
function ConfigureProjectsContent({ ariaLabel, filters, toolbarControls }: Readonly<ContentProps>) {
  const { formatMessage } = useIntl();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const {
    isAvailable: isCiConfigurationAvailable,
    offeredProviders,
    settingsByProvider,
  } = useCiConfigurationAvailability();
  const ciSelection = useCiProjectSelection(offeredProviders);
  const { openRun } = useCiConfigurationRunParam();
  const [isConfigureCiOpen, setIsConfigureCiOpen] = useState(false);

  const selectedCount = ciSelection.selectedKeys.length;

  return (
    <>
      {isCiConfigurationAvailable && (
        <>
          <CiConfigurationActiveRunNotice onView={openRun} />

          <div className="sw:mb-4 sw:flex sw:items-center sw:justify-between sw:gap-4">
            <div className="sw:flex sw:flex-col sw:gap-1">
              <Text isSubtle>
                {selectedCount === 0
                  ? formatMessage({
                      id: offeredProviders.includes(CiConfigurationProvider.Github)
                        ? 'onboarding_dashboard.ci_configuration.selection.hint.with_github'
                        : 'onboarding_dashboard.ci_configuration.selection.hint',
                    })
                  : formatMessage(
                      { id: 'onboarding_dashboard.ci_configuration.selection.summary' },
                      { count: selectedCount },
                    )}
              </Text>

              {selectedCount > 0 && offeredProviders.length > 1 && (
                <Text isSubtle size={TextSize.Small}>
                  {formatMessage({
                    id: 'onboarding_dashboard.ci_configuration.selection.single_platform',
                  })}
                </Text>
              )}
            </div>

            <Button
              isDisabled={selectedCount === 0}
              onClick={() => {
                trackActionSelected(OnboardingDashboardAction.OpenCiConfiguration);
                setIsConfigureCiOpen(true);
              }}
              variety={ButtonVariety.Primary}
            >
              {formatMessage({ id: 'onboarding_dashboard.ci_configuration.action.configure' })}
            </Button>
          </div>
        </>
      )}

      <ProjectsTable
        ariaLabel={ariaLabel}
        columns={COLUMNS}
        containerClassName="sw:max-h-[calc(80vh-12rem)]"
        filters={filters}
        loadingMessageKey="onboarding_dashboard.projects.loading"
        pageSize={PAGE_SIZE}
        renderRow={(project) => (
          <ConfigureProjectRow
            isSelected={isCiConfigurationAvailable ? ciSelection.isSelected(project) : undefined}
            key={project.key}
            project={project}
            selectionCell={
              isCiConfigurationAvailable ? (
                <CiProjectSelectionCell
                  context={ciSelection.context}
                  isSelected={ciSelection.isSelected(project)}
                  onCheck={(isSelected) => {
                    ciSelection.setSelected([project], isSelected);
                  }}
                  project={project}
                />
              ) : undefined
            }
          />
        )}
        searchPlaceholderKey="onboarding_dashboard.projects.search"
        searchWidth={SearchInputWidth.Medium}
        selection={
          isCiConfigurationAvailable
            ? {
                renderHeader: (projects) => (
                  <CiProjectsSelectionHeader
                    context={ciSelection.context}
                    isSelected={ciSelection.isSelected}
                    onCheck={ciSelection.setSelected}
                    projects={projects}
                  />
                ),
              }
            : undefined
        }
        toolbarControls={toolbarControls}
        wrapPage={wrapPageWithCiConfigurationStatus}
      />

      {isConfigureCiOpen && ciSelection.selectedProvider !== undefined && (
        <ConfigureCiModal
          onClose={() => {
            setIsConfigureCiOpen(false);
          }}
          onStarted={(runId) => {
            ciSelection.clear();
            setIsConfigureCiOpen(false);
            openRun(runId);
          }}
          projectKeys={ciSelection.selectedKeys}
          provider={ciSelection.selectedProvider}
          settings={settingsByProvider[ciSelection.selectedProvider]}
        />
      )}
    </>
  );
}

const TopAnchoredModal = styled(Modal)`
  top: calc((100vh - ${cssVar('sizes-overlays-max-height-default')}) / 2);
  transform: translateX(-50%);
`;

interface RowProps {
  isSelected?: boolean;
  project: OnboardingProject;
  /** Leading checkbox cell, present only when the table has a selection column. */
  selectionCell?: ReactNode;
}

function ConfigureProjectRow({ isSelected, project, selectionCell }: Readonly<RowProps>) {
  const { formatMessage } = useIntl();

  const ciStatus = useCiConfigurationProjectStatus(project.key);
  const analysisBadge = getAnalysisModeBadge(project);

  return (
    <Table.Row selected={isSelected}>
      {selectionCell}

      <Table.Cell className="sw:justify-start">
        <RepositoryCell
          alm={project.alm}
          name={project.name}
          projectKey={project.key}
          subtitle={project.path}
        />
      </Table.Cell>

      <Table.Cell>
        <ProjectStatusBadge ciStatus={ciStatus} project={project} />
      </Table.Cell>

      <Table.CellBadge variety={analysisBadge?.variety ?? BadgeVariety.Neutral}>
        {isDefined(analysisBadge)
          ? formatMessage({ id: analysisBadge.labelKey })
          : formatMessage({ id: 'none' })}
      </Table.CellBadge>

      <Table.Cell className="sw:justify-start">
        {isDefined(project.lastScan) ? (
          <DateFormatter date={project.lastScan} />
        ) : (
          <Text>{NO_DATA}</Text>
        )}
      </Table.Cell>

      <ProjectRowActionsCell ciStatus={ciStatus} project={project} />
    </Table.Row>
  );
}
