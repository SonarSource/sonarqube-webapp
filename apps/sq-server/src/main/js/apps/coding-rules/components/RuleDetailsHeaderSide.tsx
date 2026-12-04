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

import { useIntl } from 'react-intl';
import styled from '@emotion/styled';
import { cssVar, Text } from '@sonarsource/echoes-react';
import React from 'react';
import { CleanCodeAttributePill } from '~shared/components/badges/CleanCodeAttributePill';
import { isDefined } from '~shared/helpers/types';
import { IssueSeverity } from '~shared/types/issues';
import { RuleDetails } from '~shared/types/rules';
import SoftwareImpactPillList from '~sq-server-commons/components/shared/SoftwareImpactPillList';

import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';

interface Props {
  ruleDetails: RuleDetails;
}

export default function RuleDetailsHeaderSide({ ruleDetails }: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const hasCleanCodeAttribute =
    ruleDetails.cleanCodeAttributeCategory && ruleDetails.cleanCodeAttribute;
  const hasSoftwareImpact = isDefined(ruleDetails.impacts) && ruleDetails.impacts.length > 0;
  const { data: isStandardMode } = useStandardExperienceModeQuery();

  if (!hasCleanCodeAttribute && !hasSoftwareImpact) {
    return null;
  }

  return (
    <StyledSection className="sw:flex sw:flex-col sw:pl-4 sw:gap-6 sw:max-w-[250px]">
      {hasSoftwareImpact && (
        <RuleHeaderInfo
          title={
            isStandardMode
              ? formatMessage({ id: 'type' })
              : formatMessage({ id: 'coding_rules.software_qualities.label' })
          }
        >
          <SoftwareImpactPillList
            className="sw:flex-wrap"
            issueSeverity={ruleDetails.severity as IssueSeverity}
            issueType={ruleDetails.type}
            softwareImpacts={ruleDetails.impacts}
            type="rule"
          />
        </RuleHeaderInfo>
      )}

      {ruleDetails.cleanCodeAttributeCategory &&
        ruleDetails.cleanCodeAttribute &&
        !isStandardMode && (
          <RuleHeaderInfo title={formatMessage({ id: 'coding_rules.cct_attribute.label' })}>
            <CleanCodeAttributePill
              cleanCodeAttribute={ruleDetails.cleanCodeAttribute}
              cleanCodeAttributeCategory={ruleDetails.cleanCodeAttributeCategory}
              type="rule"
            />
          </RuleHeaderInfo>
        )}
    </StyledSection>
  );
}

interface RuleHeaderMetaItemProps {
  children: React.ReactNode;
  className?: string;
  title: string;
}

function RuleHeaderInfo({ children, title, ...props }: Readonly<RuleHeaderMetaItemProps>) {
  return (
    <div {...props}>
      <Text as="div" className="sw:mb-1" isHighlighted isSubtle size="small">
        {title}
      </Text>
      {children}
    </div>
  );
}

const StyledSection = styled.div`
  border-left: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
`;
