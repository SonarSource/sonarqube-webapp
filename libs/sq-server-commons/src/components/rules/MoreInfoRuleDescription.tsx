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

import { FormattedMessage } from 'react-intl';
import styled from '@emotion/styled';
import { Button, cssVar, Heading } from '@sonarsource/echoes-react';
import * as React from 'react';
import { enforceMinHeadingLevel } from '~shared/helpers/headings';
import { RuleDescriptionSection } from '~shared/types/rules';
import { FlagMessage } from '../../design-system';
import { getIntl } from '../../helpers/l10nBundle';
import RuleDescription from './RuleDescription';
import DefenseInDepth from './educationPrinciples/DefenseInDepth';
import NeverTrustUserInput from './educationPrinciples/NeverTrustUserInput';

interface Props {
  displayEducationalPrinciplesNotification?: boolean;
  educationPrinciples?: string[];
  educationPrinciplesRef?: React.RefObject<HTMLDivElement | null>;
  isHunterAgent?: boolean;
  language?: string;
  /** When set, titles and descriptions are exposed at this heading level or deeper. */
  minHeadingLevel?: number;
  sections?: RuleDescriptionSection[];
}

const EDUCATION_PRINCIPLES_MAP: Record<string, React.ComponentType<React.PropsWithChildren>> = {
  defense_in_depth: DefenseInDepth,
  never_trust_user_input: NeverTrustUserInput,
};

export default class MoreInfoRuleDescription extends React.PureComponent<Props> {
  handleNotificationScroll = () => {
    const element = this.props.educationPrinciplesRef?.current;

    if (element) {
      element.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }
  };

  render() {
    const {
      displayEducationalPrinciplesNotification,
      isHunterAgent,
      language,
      minHeadingLevel,
      sections = [],
      educationPrinciples = [],
      educationPrinciplesRef,
    } = this.props;
    const intl = getIntl();

    return (
      <div className="sw:my-6 rule-desc">
        {displayEducationalPrinciplesNotification && (
          <FlagMessage variant="info">
            <p className="sw:my-1">
              <FormattedMessage id="coding_rules.more_info.notification_message" />
            </p>

            <Button
              className="sw:whitespace-nowrap"
              onClick={() => {
                this.handleNotificationScroll();
              }}
            >
              <FormattedMessage id="coding_rules.more_info.scroll_message" />
            </Button>
          </FlagMessage>
        )}

        {sections.length > 0 && (
          <>
            <Heading aria-level={minHeadingLevel} as="h2" hasMarginBottom>
              {intl.formatMessage({ id: 'coding_rules.more_info.resources.title' })}
            </Heading>
            <RuleDescription
              isHunterAgent={isHunterAgent}
              language={language}
              minHeadingLevel={minHeadingLevel && minHeadingLevel + 1}
              sections={sections}
            />
          </>
        )}

        {educationPrinciples.length > 0 && (
          <>
            <Heading
              aria-level={minHeadingLevel}
              as="h2"
              hasMarginBottom
              ref={educationPrinciplesRef}
            >
              {intl.formatMessage({ id: 'coding_rules.more_info.education_principles.title' })}
            </Heading>

            {educationPrinciples.map((key) => {
              const Concept = EDUCATION_PRINCIPLES_MAP[key];

              if (Concept === undefined) {
                return null;
              }

              return (
                <StyledEducationPrinciples
                  className="sw:mt-4 sw:p-4 sw:rounded-1"
                  key={key}
                  ref={(node) => {
                    // The headings come from the principle's HTML content, so aria-level is set after render
                    enforceMinHeadingLevel(node, minHeadingLevel && minHeadingLevel + 1);
                  }}
                >
                  <Concept />
                </StyledEducationPrinciples>
              );
            })}
          </>
        )}
      </div>
    );
  }
}

const StyledEducationPrinciples = styled.div`
  background-color: ${cssVar('color-surface-default')};
  border: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};

  & h3:first-of-type {
    margin-top: 0;
  }
`;
