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
  Button,
  ButtonVariety,
  LinkStandalone,
  Text,
  TextSize,
  cssVar,
  IconInheritance,
} from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Badge, OverridenIcon, SeparatorCircleIcon } from '~design-system';
import { CleanCodeAttributePill } from '~shared/components/badges/CleanCodeAttributePill';
import { RuleStatusBadge } from '~shared/components/coding-rules/RuleStatusBadge';
import { getImpactsDiffBySeverity } from '~shared/helpers/rules';
import { IssueSeverity } from '~shared/types/issues';
import { Rule, RuleActivationAdvanced, RuleStatus } from '~shared/types/rules';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';
import SoftwareImpactPillList from '~sq-server-commons/components/shared/SoftwareImpactPillList';
import TagsList from '~sq-server-commons/components/tags/TagsList';

import { getRuleUrl } from '~sq-server-commons/helpers/urls';
import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';
import {
  useActivateRuleMutation,
  useDeactivateRuleMutation,
} from '~sq-server-commons/queries/quality-profiles';
import { useRuleDetailsQuery } from '~sq-server-commons/queries/rules';
import { BaseProfile } from '~sq-server-commons/types/quality-profiles';
import ActivatedRuleActions from './ActivatedRuleActions';
import ActivationButton from './ActivationButton';

interface Props {
  activation?: RuleActivationAdvanced;
  canDeactivateInherited?: boolean;
  isLoggedIn: boolean;
  onActivate: (profile: string, rule: string, activation: RuleActivationAdvanced) => void;
  onDeactivate: (profile: string, rule: string) => void;
  onOpen: (ruleKey: string) => void;
  rule: Rule;
  selectRule: (key: string) => void;
  selected: boolean;
  selectedProfile?: BaseProfile;
}

function RuleListItem(props: Readonly<Props>) {
  const {
    activation: initialActivation,
    rule,
    selectedProfile,
    isLoggedIn,
    selected,
    selectRule,
    canDeactivateInherited,
    onDeactivate,
    onActivate,
    onOpen,
  } = props;
  const { formatMessage } = useIntl();
  const [ruleIsChanged, setRuleIsChanged] = React.useState(false);
  const { data } = useRuleDetailsQuery(
    { key: rule.key, actives: true },
    { enabled: ruleIsChanged },
  );
  const { mutate: activateRule } = useActivateRuleMutation(() => {
    setRuleIsChanged(true);
  });
  const { mutate: deactivateRule } = useDeactivateRuleMutation((data) => {
    onDeactivate(data.key, data.rule);
  });
  const { data: isStandardMode } = useStandardExperienceModeQuery();

  const activation =
    data && ruleIsChanged
      ? data.actives?.find((item) => item.qProfile === selectedProfile?.key)
      : initialActivation;

  const { activationImpacts, ruleImpacts } = getImpactsDiffBySeverity(
    rule.impacts,
    activation?.impacts,
  );

  React.useEffect(() => {
    if (data && selectedProfile) {
      const newActivation = data.actives?.find((item) => item.qProfile === selectedProfile?.key);
      if (newActivation) {
        onActivate(selectedProfile?.key, rule.key, newActivation);
        setRuleIsChanged(false);
      }
    }
  }, [data, rule.key, selectedProfile, onActivate]);

  const handleDeactivate = () => {
    if (selectedProfile) {
      deactivateRule({
        key: selectedProfile.key,
        rule: rule.key,
      });
    }
  };

  const handleActivate = () => {
    setRuleIsChanged(true);
    return Promise.resolve();
  };

  const handleRevert = (key?: string) => {
    if (key !== undefined) {
      activateRule({
        key,
        rule: rule.key,
        reset: true,
      });
    }
  };

  const handleNameClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // cmd(ctrl) + click should open a rule permalink in a new tab
    const isLeftClickEvent = event.button === 0;
    const isModifiedEvent = !!(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey);
    if (isModifiedEvent || !isLeftClickEvent) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    onOpen(rule.key);
  };

  const renderActivation = () => {
    if (!activation || selectedProfile?.parentName === undefined) {
      return null;
    }

    if (!['OVERRIDES', 'INHERITED'].includes(activation.inherit)) {
      return null;
    }

    return (
      <div className="sw:mr-2 sw:shrink-0">
        {activation.inherit === 'OVERRIDES' && (
          <Tooltip
            content={formatMessage(
              { id: 'coding_rules.overrides' },
              { 0: String(selectedProfile.name), 1: String(selectedProfile.parentName) },
              { ignoreTag: true },
            )}
          >
            <OverridenIcon className="sw:ml-1" />
          </Tooltip>
        )}
        {activation.inherit === 'INHERITED' && (
          <Tooltip
            content={formatMessage(
              { id: 'coding_rules.inherits' },
              { 0: String(selectedProfile.name), 1: String(selectedProfile.parentName) },
              { ignoreTag: true },
            )}
          >
            <IconInheritance className="sw:ml-1" />
          </Tooltip>
        )}
      </div>
    );
  };

  const renderActions = () => {
    if (!selectedProfile || !isLoggedIn) {
      return null;
    }

    const canCopy = selectedProfile.actions?.copy;
    if (selectedProfile.isBuiltIn && canCopy) {
      return (
        <div className="sw:ml-4">
          <Tooltip content={formatMessage({ id: 'coding_rules.need_extend_or_copy' })}>
            <Button isDisabled variety={ButtonVariety.DangerOutline}>
              <FormattedMessage
                id={['coding_rules', activation ? 'deactivate' : 'activate'].join('.')}
              />
            </Button>
          </Tooltip>
        </div>
      );
    }

    const canEdit = selectedProfile.actions?.edit;
    if (!canEdit) {
      return null;
    }

    if (activation) {
      return (
        <ActivatedRuleActions
          activation={activation}
          canDeactivateInherited={canDeactivateInherited}
          handleDeactivate={handleDeactivate}
          handleRevert={handleRevert}
          onActivate={handleActivate}
          profile={selectedProfile}
          ruleDetails={rule}
          showDeactivated
        />
      );
    }

    return (
      <div className="sw:ml-4">
        {!rule.isTemplate && (
          <ActivationButton
            buttonText={formatMessage({ id: 'coding_rules.activate' })}
            modalHeader={formatMessage({ id: 'coding_rules.activate_in_quality_profile' })}
            onDone={handleActivate}
            profiles={[selectedProfile]}
            rule={rule}
          />
        )}
      </div>
    );
  };

  const allTags = [...(rule.tags ?? []), ...(rule.sysTags ?? [])];
  const ruleNameId = `rule-name-${rule.key}`;

  return (
    <ListItemStyled
      aria-current={selected}
      className="it__coding-rule sw:p-3 sw:mb-4 sw:rounded-1"
      data-rule={rule.key}
      onClick={() => {
        selectRule(rule.key);
      }}
      selected={selected}
    >
      <section aria-labelledby={ruleNameId} className="sw:flex sw:flex-col sw:gap-3">
        <div className="sw:flex sw:justify-between sw:items-center">
          <div className="sw:flex sw:items-center">
            {renderActivation()}

            <span id={ruleNameId}>
              <LinkStandalone
                className="sw:typo-semibold"
                onClick={handleNameClick}
                to={getRuleUrl(rule.key)}
              >
                {rule.name}
              </LinkStandalone>
            </span>
          </div>

          <div>
            {rule.cleanCodeAttributeCategory !== undefined && !isStandardMode && (
              <CleanCodeAttributePill
                cleanCodeAttributeCategory={rule.cleanCodeAttributeCategory}
                type="rule"
              />
            )}
          </div>
        </div>

        <div className="sw:flex sw:items-center">
          <div className="sw:grow sw:flex sw:gap-2 sw:items-center sw:typo-sm">
            {isStandardMode && (
              <>
                {activation && activation.severity !== rule.severity && (
                  <Text isSubtle size={TextSize.Small}>
                    {formatMessage({ id: 'coding_rules.activation_custom_severity' }, { count: 1 })}
                  </Text>
                )}
                <SoftwareImpactPillList
                  ariaLabel={formatMessage(
                    { id: 'coding_rules.software_impacts_aria_label' },
                    { key: rule.key },
                  )}
                  issueSeverity={(activation?.severity ?? rule.severity) as IssueSeverity}
                  issueType={rule.type}
                  softwareImpacts={rule.impacts}
                  tooltipMessageId={
                    activation && activation.severity !== rule.severity
                      ? 'coding_rules.impact_severity.tooltip_customized.standard'
                      : undefined
                  }
                  type="rule"
                />
              </>
            )}
            {!isStandardMode && (
              <>
                {ruleImpacts.length > 0 && (
                  <SoftwareImpactPillList
                    ariaLabel={formatMessage(
                      { id: 'coding_rules.rule_impacts_aria_label' },
                      { key: rule.key },
                    )}
                    issueSeverity={rule.severity as IssueSeverity}
                    issueType={rule.type}
                    softwareImpacts={ruleImpacts}
                    type="rule"
                  />
                )}
                {ruleImpacts.length > 0 && activationImpacts.length > 0 && (
                  <SeparatorCircleIcon aria-hidden />
                )}
                {activationImpacts.length > 0 && (
                  <>
                    <Text isSubtle size={TextSize.Small}>
                      {formatMessage(
                        { id: 'coding_rules.activation_custom_severity' },
                        { count: activationImpacts.length },
                      )}
                    </Text>
                    <SoftwareImpactPillList
                      ariaLabel={formatMessage(
                        { id: 'coding_rules.custom_activation_impacts_aria_label' },
                        { key: rule.key },
                      )}
                      issueSeverity={activation?.severity as IssueSeverity}
                      issueType={rule.type}
                      softwareImpacts={activationImpacts}
                      tooltipMessageId="coding_rules.impact_severity.tooltip_customized.mqr"
                      type="rule"
                    />
                  </>
                )}
              </>
            )}
          </div>

          <Text
            as="ul"
            className="sw:flex sw:flex-row sw:gap-1 sw:items-center sw:list-none"
            isSubtle
            size={TextSize.Small}
          >
            <li>{rule.langName}</li>

            {rule.isTemplate && (
              <>
                <SeparatorCircleIcon aria-hidden as="li" />
                <li>
                  <Tooltip content={formatMessage({ id: 'coding_rules.rule_template.title' })}>
                    <span>
                      <Badge>
                        <FormattedMessage id="coding_rules.rule_template" />
                      </Badge>
                    </span>
                  </Tooltip>
                </li>
              </>
            )}

            {rule.status !== RuleStatus.Ready && (
              <>
                <SeparatorCircleIcon aria-hidden as="li" />
                <li>
                  <RuleStatusBadge rule={rule} />
                </li>
              </>
            )}

            {allTags.length > 0 && (
              <>
                <SeparatorCircleIcon aria-hidden as="li" />
                <li>
                  <TagsList allowUpdate={false} className="sw:typo-sm" tags={allTags} />
                </li>
              </>
            )}
          </Text>

          <div className="sw:flex sw:items-center">{renderActions()}</div>
        </div>
      </section>
    </ListItemStyled>
  );
}

const ListItemStyled = styled.li<{ selected: boolean }>`
  background-color: ${cssVar('color-surface-default')};
  outline: ${(props) =>
    props.selected
      ? `${cssVar('focus-border-width-default')} solid ${cssVar('color-border-accent-default')}`
      : `${cssVar('border-width-default')} solid ${cssVar('color-border-weak')}`};
  outline-offset: -2px;
`;

export default React.memo(RuleListItem);
