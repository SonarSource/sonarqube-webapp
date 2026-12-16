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
import { cssVar, Link, LinkHighlight, Text, TextSize } from '@sonarsource/echoes-react';
import { FormattedMessage } from 'react-intl';
import { ComponentQualifier } from '~shared/types/component';
import { AiCodeAssuranceStatus } from '~sq-server-commons/api/ai-code-assurance';
import DocumentationLink from '~sq-server-commons/components/common/DocumentationLink';
import AICodeAssuranceStatus from '~sq-server-commons/components/typography/AICodeAssuranceStatus';
import { useAvailableFeatures } from '~sq-server-commons/context/available-features/withAvailableFeatures';
import { DocLink } from '~sq-server-commons/helpers/doc-links';
import { getProjectQualityGateUrl } from '~sq-server-commons/helpers/urls';
import { useProjectBranchesAiCodeAssuranceStatusQuery } from '~sq-server-commons/queries/ai-code-assurance';
import { Branch } from '~sq-server-commons/types/branch-like';
import { Feature } from '~sq-server-commons/types/features';
import { Component } from '~sq-server-commons/types/types';

interface Props {
  branch?: Branch;
  component: Component;
}

export default function AICodeStatus(props: Readonly<Props>) {
  const { branch, component } = props;
  const { hasFeature } = useAvailableFeatures();

  const { data: aiCodeAssuranceStatus } = useProjectBranchesAiCodeAssuranceStatusQuery(
    {
      project: component,
      branch: branch?.name,
    },
    {
      enabled:
        component.qualifier === ComponentQualifier.Project && hasFeature(Feature.AiCodeAssurance),
    },
  );

  if (aiCodeAssuranceStatus === undefined) {
    return null;
  }

  return (
    <>
      {aiCodeAssuranceStatus !== AiCodeAssuranceStatus.NONE && (
        <AICodeAssuranceStatusWrapper className="sw:ml-6 sw:pl-6">
          <AICodeAssuranceStatus aiCodeAssuranceStatus={aiCodeAssuranceStatus} isHighlighted />
          <Text as="p" className="sw:mt-2" isSubtle size={TextSize.Small}>
            {aiCodeAssuranceStatus === AiCodeAssuranceStatus.AI_CODE_ASSURED_OFF &&
              component.configuration?.showQualityGates && (
                <FormattedMessage
                  id="projects.branches.AI_CODE_ASSURANCE_OFF.admin.content"
                  values={{
                    link: (text) => (
                      <Link to={getProjectQualityGateUrl(component.key)}>{text}</Link>
                    ),
                  }}
                />
              )}

            {aiCodeAssuranceStatus === AiCodeAssuranceStatus.AI_CODE_ASSURED_OFF &&
              !component.configuration?.showQualityGates && (
                <FormattedMessage
                  id="projects.branches.AI_CODE_ASSURANCE_OFF.content"
                  values={{
                    link: (text) => (
                      <DocumentationLink
                        className="sw:text-nowrap"
                        enableOpenInNewTab
                        highlight={LinkHighlight.Subtle}
                        to={DocLink.AiCodeAssuranceQualifyQualityGate}
                      >
                        {text}
                      </DocumentationLink>
                    ),
                  }}
                />
              )}

            {aiCodeAssuranceStatus !== AiCodeAssuranceStatus.AI_CODE_ASSURED_OFF && (
              <FormattedMessage id={`projects.branch.info.${aiCodeAssuranceStatus}.content`} />
            )}
          </Text>
        </AICodeAssuranceStatusWrapper>
      )}
    </>
  );
}

const AICodeAssuranceStatusWrapper = styled.div`
  border-left: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
`;
