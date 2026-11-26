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
  MessageCallout,
  MessageVariety,
  Modal,
  ModalSize,
  Spinner,
  Text,
} from '@sonarsource/echoes-react';
import { useEffect } from 'react';
import { useIntl } from 'react-intl';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import {
  getCiConfigurationProcessedCount,
  isTerminalCiConfigurationRunStatus,
} from '~shared/helpers/ci-configuration';
import {
  useCancelCiConfigurationRunMutation,
  useCiConfigurationRunQuery,
  useInvalidateCiConfigurationRunItems,
} from '~shared/queries/ci-configuration';
import { useInvalidateOnboardingQueries } from '~shared/queries/onboarding';
import { CiConfigurationRun } from '~shared/types/ci-configuration';
import {
  OnboardingDashboardAction,
  OnboardingDashboardSurface,
} from '~shared/types/onboarding-dashboard-telemetry';
import {
  OnboardingDashboardSurfaceProvider,
  useOnboardingDashboardTracking,
} from '../telemetry/OnboardingDashboardTelemetry';
import {
  getCiProviderMessageKey,
  RUN_STATUS_BADGE_VARIETIES,
  RUN_STATUS_LABEL_KEYS,
} from './ciConfigurationLabels';
import { CiConfigurationRunResults } from './CiConfigurationRunResults';
import { RunProgressBar } from './RunProgressBar';

const MESSAGE_PREFIX = 'onboarding_dashboard.ci_configuration';

interface Props {
  onClose: VoidFunction;
  runId: string;
}

/**
 * Follows one CI configuration run: progress, per-repository results and, while it goes on, the
 * way to cancel it. The run keeps going on the server when the modal is closed.
 */
export function CiConfigurationRunModal(props: Readonly<Props>) {
  return (
    <OnboardingDashboardSurfaceProvider surface={OnboardingDashboardSurface.ConfigureCiModal}>
      <RunModal {...props} />
    </OnboardingDashboardSurfaceProvider>
  );
}

function RunModal({ onClose, runId }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const organizationKey = useOnboardingOrganizationKey();
  const { data: run, isError } = useCiConfigurationRunQuery({ organizationKey, runId });
  const { isPending: isCancelling, mutate: cancelRun } = useCancelCiConfigurationRunMutation({
    organizationKey,
  });
  const invalidateOnboardingQueries = useInvalidateOnboardingQueries();
  const invalidateRunItems = useInvalidateCiConfigurationRunItems();

  const isTerminal = run !== undefined && isTerminalCiConfigurationRunStatus(run.status);

  // The dashboard projects may have changed, and the last results may have landed.
  useEffect(() => {
    if (isTerminal) {
      void invalidateRunItems(runId);
      void invalidateOnboardingQueries();
    }
  }, [invalidateOnboardingQueries, invalidateRunItems, isTerminal, runId]);

  return (
    <Modal
      content={run === undefined ? <RunPlaceholder isError={isError} /> : <RunDetails run={run} />}
      description={formatMessage({
        id:
          run === undefined
            ? `${MESSAGE_PREFIX}.run.description.neutral`
            : getCiProviderMessageKey(`${MESSAGE_PREFIX}.run.description`, run.provider),
      })}
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      primaryButton={
        run !== undefined && !isTerminal ? (
          <Button
            isLoading={isCancelling}
            onClick={() => {
              trackActionSelected(OnboardingDashboardAction.CancelCiConfigurationRun);
              cancelRun(runId);
            }}
            variety={ButtonVariety.Danger}
          >
            {formatMessage({ id: `${MESSAGE_PREFIX}.run.cancel` })}
          </Button>
        ) : undefined
      }
      secondaryButton={
        <Button onClick={onClose} variety={ButtonVariety.Default}>
          {formatMessage({ id: 'close' })}
        </Button>
      }
      size={ModalSize.Wide}
      title={formatMessage({ id: `${MESSAGE_PREFIX}.run.title` })}
    />
  );
}

function RunPlaceholder({ isError }: Readonly<{ isError: boolean }>) {
  const { formatMessage } = useIntl();

  if (!isError) {
    return <Spinner />;
  }

  return (
    <MessageCallout announcementMode="alert" variety={MessageVariety.Danger}>
      {formatMessage({ id: `${MESSAGE_PREFIX}.run.not_found` })}
    </MessageCallout>
  );
}

function RunDetails({ run }: Readonly<{ run: CiConfigurationRun }>) {
  const { formatMessage } = useIntl();
  const { counts } = run;
  const processed = getCiConfigurationProcessedCount(counts);

  return (
    <div className="sw:flex sw:flex-col sw:gap-4">
      <div className="sw:flex sw:items-center sw:gap-3">
        <Badge variety={RUN_STATUS_BADGE_VARIETIES[run.status]}>
          {formatMessage({ id: RUN_STATUS_LABEL_KEYS[run.status] })}
        </Badge>

        <Text isSubtle>
          {formatMessage(
            { id: `${MESSAGE_PREFIX}.run.progress` },
            { processed, total: counts.total },
          )}
        </Text>
      </div>

      {run.dryRun && (
        <Text isSubtle>
          {formatMessage({
            id: getCiProviderMessageKey(`${MESSAGE_PREFIX}.run.dry_run`, run.provider),
          })}
        </Text>
      )}

      <RunProgressBar
        ariaLabel={formatMessage({ id: `${MESSAGE_PREFIX}.run.progress.label` })}
        max={counts.total}
        value={processed}
      />

      <div className="sw:flex sw:flex-wrap sw:gap-4">
        <Text isSubtle>
          {run.dryRun
            ? formatMessage(
                { id: `${MESSAGE_PREFIX}.run.count.would_open` },
                { count: counts.wouldOpen },
              )
            : formatMessage({ id: `${MESSAGE_PREFIX}.run.count.opened` }, { count: counts.opened })}
        </Text>
        <Text isSubtle>
          {formatMessage({ id: `${MESSAGE_PREFIX}.run.count.skipped` }, { count: counts.skipped })}
        </Text>
        <Text isSubtle>
          {formatMessage({ id: `${MESSAGE_PREFIX}.run.count.failed` }, { count: counts.failed })}
        </Text>
      </div>

      {run.error !== null && run.error !== undefined && (
        <MessageCallout
          announcementMode="alert"
          title={formatMessage({ id: `${MESSAGE_PREFIX}.run.error.title` })}
          variety={MessageVariety.Danger}
        >
          {run.error}
        </MessageCallout>
      )}

      <CiConfigurationRunResults run={run} />
    </div>
  );
}
