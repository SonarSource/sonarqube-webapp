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

import { Button, Spinner } from '@sonarsource/echoes-react';
import { noop } from 'lodash';
import * as React from 'react';
import { FlagMessage, Link } from '~design-system';
import DateFromNow from '~shared/components/intl/DateFromNow';
import DateTimeFormatter from '~shared/components/intl/DateTimeFormatter';
import { StaleTime } from '~shared/queries/common';

import { getComponentBackgroundTaskUrl } from '~sq-server-commons/helpers/urls';
import { useLastActivityQuery } from '~sq-server-commons/queries/ce';
import {
  useProjectDumpStatusQuery,
  useProjectImportMutation,
} from '~sq-server-commons/queries/project-dump';
import { DumpTask } from '~sq-server-commons/types/project-dump';
import { TaskStatuses, TaskTypes } from '~sq-server-commons/types/tasks';
import { getImportExportActivityParams } from '../utils';

import { FormattedMessage, useIntl } from 'react-intl';

interface Props {
  componentKey: string;
  importEnabled: boolean;
}
const PROGRESS_STATUS = [TaskStatuses.Pending, TaskStatuses.InProgress];
const REFRESH_INTERVAL = 5000;

export default function Import(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { componentKey, importEnabled } = props;

  const {
    data: task,
    refetch: refetchImportActivity,
    isLoading: isTaskLoading,
  } = useLastActivityQuery(getImportExportActivityParams(componentKey, TaskTypes.ProjectImport), {
    refetchInterval: ({ state: { data } }) => {
      return data && PROGRESS_STATUS.includes(data.status) ? REFRESH_INTERVAL : undefined;
    },
  });
  const { data: analysis, isLoading: isAnalysisActivityLoading } = useLastActivityQuery(
    getImportExportActivityParams(componentKey, TaskTypes.Report),
    {
      staleTime: StaleTime.SHORT,
    },
  );
  const {
    data: status,
    isLoading: isStatusLoading,
    refetch: refetchDumpStatus,
  } = useProjectDumpStatusQuery(componentKey, {
    refetchInterval: () => {
      return task && PROGRESS_STATUS.includes(task.status) ? REFRESH_INTERVAL : undefined;
    },
  });
  const { mutateAsync: doImport } = useProjectImportMutation();
  const isLoading = isTaskLoading || isAnalysisActivityLoading || isStatusLoading;

  const handleImport = async () => {
    try {
      await doImport(componentKey);
      refetchImportActivity();
      refetchDumpStatus();
    } catch (_) {
      noop();
    }
  };

  function renderWhenCanNotImport() {
    return (
      <span>
        <FormattedMessage id="project_dump.can_not_import" />
      </span>
    );
  }

  function renderWhenNoDump() {
    return (
      <FlagMessage variant="warning">
        <FormattedMessage id="project_dump.no_file_to_import" />
      </FlagMessage>
    );
  }

  function renderImportForm() {
    return (
      <>
        <div className="sw:mt-4">
          <FormattedMessage id="project_dump.import_form_description" />
        </div>
        <Button
          ariaLabel={formatMessage({ id: 'project_dump.do_import' })}
          className="sw:mt-4"
          onClick={handleImport}
        >
          <FormattedMessage id="project_dump.do_import" />
        </Button>
      </>
    );
  }

  function renderWhenImportSuccess(task: DumpTask) {
    return (
      <>
        {task.executedAt && (
          <DateTimeFormatter date={task.executedAt}>
            {(formatted) => (
              <FlagMessage variant="success">
                <FormattedMessage
                  id="project_dump.import_success"
                  ignoreTag
                  values={{ 0: String(formatted) }}
                />
              </FlagMessage>
            )}
          </DateTimeFormatter>
        )}
      </>
    );
  }

  function renderWhenImportPending(task: DumpTask) {
    return (
      <>
        <Spinner />
        <DateTimeFormatter date={task.submittedAt}>
          {(formatted) => (
            <span>
              <FormattedMessage
                id="project_dump.pending_import"
                ignoreTag
                values={{ 0: String(formatted) }}
              />
            </span>
          )}
        </DateTimeFormatter>
      </>
    );
  }

  function renderWhenImportInProgress(task: DumpTask) {
    return (
      <>
        <Spinner />
        {task.startedAt && (
          <DateFromNow date={task.startedAt}>
            {(fromNow) => (
              <span>
                <FormattedMessage
                  id="project_dump.in_progress_import"
                  ignoreTag
                  values={{ 0: String(fromNow) }}
                />
              </span>
            )}
          </DateFromNow>
        )}
      </>
    );
  }

  function renderWhenImportFailed() {
    const { componentKey } = props;
    const detailsUrl = getComponentBackgroundTaskUrl(
      componentKey,
      TaskStatuses.Failed,
      TaskTypes.ProjectImport,
    );

    return (
      <div>
        <FlagMessage variant="error">
          <FormattedMessage id="project_dump.failed_import" />
          <Link className="sw:ml-1" to={detailsUrl}>
            <FormattedMessage id="project_dump.see_details" />
          </Link>
        </FlagMessage>
        {renderImportForm()}
      </div>
    );
  }

  function renderContent(): React.ReactNode {
    switch (task?.status) {
      case TaskStatuses.Success:
        if (!analysis) {
          return renderWhenImportSuccess(task);
        }
        break;
      case TaskStatuses.Pending:
        return renderWhenImportPending(task);
      case TaskStatuses.InProgress:
        return renderWhenImportInProgress(task);
      case TaskStatuses.Failed:
        return renderWhenImportFailed();
      default:
        if (status && !status.canBeImported) {
          return renderWhenCanNotImport();
        } else if (status && status.dumpToImport === undefined) {
          return renderWhenNoDump();
        }
        return <div>{renderImportForm()}</div>;
    }
  }

  return (
    <>
      <div className="sw:my-4">
        <h2 className="sw:heading-lg">
          <FormattedMessage id="project_dump.import" />
        </h2>
      </div>
      <Spinner isLoading={isLoading}>
        {importEnabled ? (
          renderContent()
        ) : (
          <div>
            <FormattedMessage id="project_dump.import_form_description_disabled" />
          </div>
        )}
      </Spinner>
    </>
  );
}
