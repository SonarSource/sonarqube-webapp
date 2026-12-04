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

import { FormattedMessage, useIntl } from 'react-intl';
import { Link, Spinner } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import * as React from 'react';
import { useComponent } from '../../context/componentContext/withComponentContext';
import { FlagMessage } from '../../design-system';

import { useBranchWarningQuery } from '../../queries/branch';
import { useComponentTasksQuery } from '../../queries/ce';
import { TaskStatuses } from '../../types/tasks';
import { Component } from '../../types/types';
import { AnalysisErrorModal } from './AnalysisErrorModal';
import AnalysisWarningsModal from './AnalysisWarningsModal';

export interface HeaderMetaProps {
  className?: string;
  component: Component;
}

export function AnalysisStatus(props: Readonly<HeaderMetaProps>) {
  const { formatMessage } = useIntl();

  const { className, component } = props;
  const { isPending, isInProgress } = useComponent();
  const { data: componentTasks } = useComponentTasksQuery(component.key);
  const { data: warnings, isLoading } = useBranchWarningQuery(component);

  const [modalIsVisible, setDisplayModal] = React.useState(false);

  const openModal = React.useCallback(() => {
    setDisplayModal(true);
  }, [setDisplayModal]);

  const closeModal = React.useCallback(() => {
    setDisplayModal(false);
  }, [setDisplayModal]);

  if (isInProgress || isPending) {
    return (
      <div className={classNames('sw:flex sw:items-center', className)} data-test="analysis-status">
        <Spinner />

        <span className="sw:ml-1">
          {isInProgress ? (
            <FormattedMessage id="project_navigation.analysis_status.in_progress" />
          ) : (
            <FormattedMessage id="project_navigation.analysis_status.pending" />
          )}
        </span>
      </div>
    );
  }

  if (componentTasks?.current?.status === TaskStatuses.Failed) {
    return (
      <>
        <FlagMessage className={className} data-test="analysis-status" variant="error">
          <span>
            <FormattedMessage id="project_navigation.analysis_status.failed" />
          </span>

          {/* TODO: replace the Link below with a lighweight/discreet button component */}
          {/* when it is available in Echoes */}
          <Link
            aria-label={formatMessage({
              id: 'project_navigation.analysis_status.details_link.label',
            })}
            className="sw:ml-1"
            enableBlurAfterClick
            enablePreventDefault
            onClick={openModal}
            to={{}}
          >
            <FormattedMessage id="project_navigation.analysis_status.details_link" />
          </Link>
        </FlagMessage>

        {modalIsVisible && (
          <AnalysisErrorModal
            component={component}
            currentTask={componentTasks?.current}
            onClose={closeModal}
          />
        )}
      </>
    );
  }

  if (!isLoading && warnings && warnings.length > 0) {
    return (
      <>
        <FlagMessage className={className} data-test="analysis-status" variant="warning">
          <span>
            <FormattedMessage id="project_navigation.analysis_status.warnings" />
          </span>

          {/* TODO: replace the Link below with a lighweight/discreet button component */}
          {/* when it is available in Echoes */}
          <Link
            aria-label={formatMessage({
              id: 'project_navigation.analysis_status.details_link.label',
            })}
            className="sw:ml-1"
            enableBlurAfterClick
            enablePreventDefault
            onClick={openModal}
            to={{}}
          >
            <FormattedMessage id="project_navigation.analysis_status.details_link" />
          </Link>
        </FlagMessage>

        {modalIsVisible && (
          <AnalysisWarningsModal component={component} onClose={closeModal} warnings={warnings} />
        )}
      </>
    );
  }

  return null;
}
