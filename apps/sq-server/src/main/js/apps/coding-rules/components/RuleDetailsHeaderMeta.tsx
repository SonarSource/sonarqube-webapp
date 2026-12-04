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

import { Text, ToggleTip } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Badge, Link, SeparatorCircleIcon } from '~design-system';
import { RuleStatusBadge } from '~shared/components/coding-rules/RuleStatusBadge';
import { isDefined } from '~shared/helpers/types';
import { RuleDetails, RuleStatus } from '~shared/types/rules';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';

import { getRuleUrl } from '~sq-server-commons/helpers/urls';

const EXTERNAL_RULE_REPO_PREFIX = 'external_';

interface Props {
  children: React.ReactNode;
  referencedRepositories: Record<string, { key: string; language: string; name: string }>;
  ruleDetails: RuleDetails;
}

export default function RuleDetailsHeaderMeta(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { referencedRepositories, ruleDetails, children } = props;
  const repository = referencedRepositories[ruleDetails.repo];
  const externalEngine = ruleDetails.repo.replace(new RegExp(`^${EXTERNAL_RULE_REPO_PREFIX}`), '');

  return (
    <Text
      as="ul"
      className="sw:list-none sw:flex sw:flex-row sw:flex-wrap sw:items-center sw:gap-2 sw:p-0 sw:m-0 sw:max-w-full"
      isSubtle
      size="small"
    >
      {/* Template */}
      {!ruleDetails.isExternal && ruleDetails.isTemplate && (
        <>
          <li>
            <Tooltip content={<FormattedMessage id="coding_rules.rule_template.title" />}>
              <span className="it__coding-rules-detail-property">
                <FormattedMessage id="coding_rules.rule_template" />
              </span>
            </Tooltip>
          </li>
          <SeparatorCircleIcon aria-hidden as="li" />
        </>
      )}
      {/* Parent template */}
      {!ruleDetails.isExternal && ruleDetails.templateKey && (
        <>
          <li
            className="it__coding-rules-detail-property sw:flex sw:items-center sw:gap-1"
            data-meta="parent"
          >
            <span>
              <FormattedMessage id="coding_rules.custom_rule" />
              {' ('}
              <Link to={getRuleUrl(ruleDetails.templateKey)}>
                <FormattedMessage id="coding_rules.show_template" />
              </Link>
              {') '}
            </span>

            <ToggleTip description={<FormattedMessage id="coding_rules.custom_rule.help" />} />
          </li>
          <SeparatorCircleIcon aria-hidden as="li" />
        </>
      )}
      {/* Key */}
      <li className="sw:flex sw:gap-1">
        <span>
          <FormattedMessage id="coding_rules.rule_id" />
        </span>
        <span className="sw:font-semibold">{ruleDetails.key}</span>
      </li>
      {/* Scope */}
      {ruleDetails.scope && (
        <>
          <SeparatorCircleIcon aria-hidden as="li" />
          <li className="sw:flex sw:gap-1">
            <span>
              <FormattedMessage id="coding_rules.analysis_scope" />
            </span>
            <span className="sw:font-semibold">
              <FormattedMessage id={['coding_rules.scope', ruleDetails.scope].join('.')} />
            </span>
          </li>
        </>
      )}
      {/* Repository */}
      {repository && (
        <>
          <SeparatorCircleIcon aria-hidden as="li" />
          <li className="sw:flex sw:gap-1">
            <span>
              <FormattedMessage id="coding_rules.repository" />
            </span>
            <span
              className="it__coding-rules-detail-property sw:font-semibold"
              data-meta="repository"
            >
              {repository.name} ({ruleDetails.langName})
            </span>
          </li>
        </>
      )}
      {/* Engine */}
      {ruleDetails.isExternal && ruleDetails.repo && externalEngine && (
        <>
          <SeparatorCircleIcon aria-hidden as="li" />
          <li>
            <Tooltip
              content={formatMessage(
                { id: 'coding_rules.external_rule.engine_tooltip' },
                { 0: String(externalEngine) },
                { ignoreTag: true },
              )}
            >
              <div className="sw:flex sw:gap-1">
                <span>
                  <FormattedMessage id="coding_rules.external_rule.engine" />
                </span>
                <span
                  className="it__coding-rules-detail-property sw:font-semibold"
                  data-meta="engine"
                >
                  <Badge>{externalEngine}</Badge>
                </span>
              </div>
            </Tooltip>
          </li>
        </>
      )}
      {/* Status */}
      {!ruleDetails.isExternal && ruleDetails.status !== RuleStatus.Ready && (
        <>
          <SeparatorCircleIcon aria-hidden as="li" />
          <li>
            <RuleStatusBadge rule={ruleDetails} />
          </li>
        </>
      )}
      {/* Effort */}

      {ruleDetails.remFnType && isDefined(ruleDetails.remFnBaseEffort) && (
        <>
          <SeparatorCircleIcon aria-hidden as="li" />
          <li className="sw:flex sw:gap-1">
            <span>
              <FormattedMessage id="coding_rules.remediation_effort" />
            </span>
            <span
              className="it__coding-rules-detail-property sw:font-semibold"
              data-meta="remediation-function"
            >
              {` ${ruleDetails.remFnBaseEffort}`}
            </span>
          </li>
        </>
      )}

      <SeparatorCircleIcon aria-hidden as="li" />
      <li>{children}</li>
    </Text>
  );
}
