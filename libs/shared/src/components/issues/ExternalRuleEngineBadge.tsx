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

import { Badge, BadgeVariety, Tooltip } from '@sonarsource/echoes-react';
import { useIntl } from 'react-intl';
import { isHunterAgentRuleEngine, isReliabilityAgentRuleEngine } from '../../helpers/issues';

interface Props {
  className?: string;
  externalRuleEngine: string;
  label?: string;
}

export function ExternalRuleEngineBadge({ className, externalRuleEngine, label }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const isDetectionAgent =
    isHunterAgentRuleEngine(externalRuleEngine) || isReliabilityAgentRuleEngine(externalRuleEngine);
  const displayName = label ?? externalRuleEngine;

  return (
    <Tooltip
      content={
        isDetectionAgent
          ? null
          : formatMessage({ id: 'issue.from_external_rule_engine' }, { 0: displayName })
      }
    >
      <Badge
        className={className}
        variety={isDetectionAgent ? BadgeVariety.Highlight : BadgeVariety.Neutral}
      >
        {displayName}
      </Badge>
    </Tooltip>
  );
}
