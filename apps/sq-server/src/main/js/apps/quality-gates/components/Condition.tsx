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
  Badge,
  Button,
  ButtonIcon,
  ButtonSize,
  ButtonVariety,
  cssVar,
  IconDelete,
  IconRefresh,
  ModalAlert,
  Text,
} from '@sonarsource/echoes-react';
import classNames from 'classnames';
import { FormattedMessage, useIntl } from 'react-intl';
import { ActionCell, ContentCell, NumericalCell, TableRow } from '~design-system';
import { Metric } from '~shared/types/measures';
import { MetricKey } from '~shared/types/metrics';
import { useMetrics } from '~sq-server-commons/context/metrics/withMetricsContext';
import { getLocalizedMetricName } from '~sq-server-commons/helpers/l10n';
import {
  getLocalizedMetricNameNoDiffMetric,
  getOperatorLabel,
  isNonEditableMetric,
  MQR_CONDITIONS_MAP,
  STANDARD_CONDITIONS_MAP,
} from '~sq-server-commons/helpers/quality-gates';
import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';
import { useDeleteConditionMutation } from '~sq-server-commons/queries/quality-gates';
import { CaycStatus, QualityGate } from '~sq-server-commons/types/types';
import { DecoratedCondition } from '../hooks/useConditions';
import ConditionValue from './ConditionValue';
import EditConditionModal from './EditConditionModal';
import UpdateConditionsFromOtherModeModal from './UpdateConditionsFromOtherModeModal';

interface Props {
  canEdit: boolean;
  condition: DecoratedCondition;
  isCaycModal?: boolean;
  metric: Metric;
  qualityGate: QualityGate;
}

export function Condition({
  condition,
  canEdit,
  metric,
  qualityGate,
  isCaycModal,
}: Readonly<Props>) {
  const { mutateAsync: deleteCondition } = useDeleteConditionMutation(qualityGate.name);
  const metrics = useMetrics();
  const intl = useIntl();
  const { formatMessage } = intl;
  const { data: isStandard } = useStandardExperienceModeQuery();
  const { op = 'GT', suffix, isDisabled } = condition;

  const isCaycCompliantAndOverCompliant = qualityGate.caycStatus !== CaycStatus.NonCompliant;
  const isMetricFromOtherMode = isStandard
    ? MQR_CONDITIONS_MAP[condition.metric as MetricKey] !== undefined
    : STANDARD_CONDITIONS_MAP[condition.metric as MetricKey] !== undefined;

  return (
    <StyledTableRow className={classNames({ disabled: isDisabled })}>
      <ContentCell className="sw:gap-2">
        {getLocalizedMetricNameNoDiffMetric(metric, metrics)}
        {isMetricFromOtherMode && canEdit && (
          <Badge className="sw:ml-2" variety="neutral">
            {formatMessage({
              id: `quality_gates.metric.${isStandard ? 'mqr' : 'standard'}_mode_short`,
            })}
          </Badge>
        )}
        {metric.hidden && (
          <Text colorOverride="echoes-color-text-danger">
            <FormattedMessage id="deprecated" />
          </Text>
        )}
        {suffix}
      </ContentCell>
      <ContentCell className="sw:whitespace-nowrap">{getOperatorLabel(op, metric)}</ContentCell>
      <NumericalCell className="sw:whitespace-nowrap">
        <ConditionValue
          condition={condition}
          isCaycCompliantAndOverCompliant={isCaycCompliantAndOverCompliant}
          isCaycModal={isCaycModal}
          metric={metric}
        />
      </NumericalCell>
      <ActionCell>
        {!isCaycModal && canEdit && (
          <>
            {isMetricFromOtherMode && (
              <UpdateConditionsFromOtherModeModal
                condition={condition}
                qualityGateName={qualityGate.name}
              >
                <ButtonIcon
                  Icon={IconRefresh}
                  ariaLabel={formatMessage(
                    { id: 'quality_gates.mqr_mode_update.single_metric.tooltip.message' },
                    {
                      metric: getLocalizedMetricNameNoDiffMetric(metric, metrics),
                      mode: formatMessage({
                        id: `settings.mode.${isStandard ? 'standard' : 'mqr'}.name`,
                      }),
                    },
                  )}
                  className="sw:mr-4"
                  variety={ButtonVariety.PrimaryGhost}
                />
              </UpdateConditionsFromOtherModeModal>
            )}
            {!isNonEditableMetric(condition.metric as MetricKey) && !isMetricFromOtherMode && (
              <EditConditionModal
                condition={condition}
                header={formatMessage({ id: 'quality_gates.update_condition' })}
                metric={metric}
                qualityGate={qualityGate}
              />
            )}

            <ModalAlert
              description={
                <FormattedMessage
                  id="quality_gates.delete_condition.confirm.message"
                  values={{ metric: getLocalizedMetricName(metric) }}
                />
              }
              primaryButton={
                <Button onClick={() => deleteCondition(condition)} variety={ButtonVariety.Danger}>
                  <FormattedMessage id="delete" />
                </Button>
              }
              secondaryButtonLabel={formatMessage({ id: 'close' })}
              title={formatMessage({ id: 'quality_gates.delete_condition' })}
            >
              <ButtonIcon
                Icon={IconDelete}
                ariaLabel={formatMessage(
                  { id: 'quality_gates.condition.delete' },
                  { metric: metric.name },
                )}
                size={ButtonSize.Medium}
                variety={ButtonVariety.DangerGhost}
              />
            </ModalAlert>
          </>
        )}
      </ActionCell>
    </StyledTableRow>
  );
}

const StyledTableRow = styled(TableRow)`
  &.disabled td div {
    color: ${cssVar('color-text-disabled')};
  }
`;
