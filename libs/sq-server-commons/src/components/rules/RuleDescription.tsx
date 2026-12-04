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
import styled from '@emotion/styled';
import { cssVar } from '@sonarsource/echoes-react';
import * as React from 'react';
import { HighlightedCode } from '~shared/components/code-snippet/HighlightedCode';
import { HtmlFormatter } from '~shared/components/typography/HtmlFormatter';
import { enforceMinHeadingLevel } from '~shared/helpers/headings';
import { SanitizeLevel } from '~shared/helpers/sanitize';
import { isDefined } from '~shared/helpers/types';
import { RuleDescriptionSection, RuleDescriptionSections } from '~shared/types/rules';
import { FlagMessage, ToggleButton } from '../../design-system';
import applyCodeDifferences from '../../helpers/code-difference';
import { highlightHtmlCode } from '../../helpers/highlightHtmlCode';

import OtherContextOption from './OtherContextOption';

const OTHERS_KEY = 'others';

interface Props {
  className?: string;
  defaultContextKey?: string;
  isHunterAgent?: boolean;
  language?: string;
  /** When set, all headings are exposed at this level or deeper, see `enforceMinHeadingLevel`. */
  minHeadingLevel?: number;
  sections: RuleDescriptionSection[];
}

interface RuleDescriptionContextDisplay {
  content: string;
  displayName: string;
  key: string;
}

export default function RuleDescription({
  className,
  defaultContextKey,
  isHunterAgent,
  language,
  minHeadingLevel,
  sections,
}: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const [contexts, setContexts] = React.useState<RuleDescriptionContextDisplay[]>([]);
  const [defaultContext, setDefaultContext] = React.useState<
    RuleDescriptionContextDisplay | undefined
  >();
  const [selectedContext, setSelectedContext] = React.useState<
    RuleDescriptionContextDisplay | undefined
  >();

  React.useEffect(() => {
    const contexts = sections
      .filter(
        (
          section,
        ): section is RuleDescriptionSection & Required<Pick<RuleDescriptionSection, 'context'>> =>
          section.context != null,
      )
      .map((section) => ({
        displayName: section.context.displayName || section.context.key,
        content: section.content,
        key: section.context.key,
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    if (contexts.length > 0) {
      contexts.push({
        displayName: formatMessage({ id: 'coding_rules.description_context.other' }),
        content: '',
        key: OTHERS_KEY,
      });
    }

    let defaultContext: RuleDescriptionContextDisplay | undefined;

    if (defaultContextKey) {
      defaultContext = contexts.find((context) => context.key === defaultContextKey);
    }

    setContexts(contexts);
    setDefaultContext(defaultContext);
    setSelectedContext(defaultContext ?? contexts[0]);
  }, [sections, defaultContextKey, formatMessage]);

  const handleToggleContext = (value: string) => {
    const selected = contexts.find((ctxt) => ctxt.displayName === value);
    if (selected) {
      setSelectedContext(selected);
    }
  };

  const introductionSection = sections?.find(
    (section) => section.key === RuleDescriptionSections.Introduction,
  )?.content;

  const options = contexts.map((ctxt) => ({
    label: ctxt.displayName,
    value: ctxt.displayName,
  }));

  if (contexts.length > 0 && selectedContext) {
    return (
      <StyledHtmlFormatter
        className={className}
        ref={(node: HTMLDivElement) => {
          applyCodeDifferences(node);
          // Rule sections are HTML from the backend, so aria-level is set after render
          enforceMinHeadingLevel(node, minHeadingLevel);
        }}
      >
        {!isHunterAgent && (
          <h2 className="sw:typo-semibold sw:mb-4">
            <FormattedMessage id="coding_rules.description_context.title" />
          </h2>
        )}
        {isDefined(introductionSection) && (
          <HighlightedCode
            className="rule-desc"
            htmlAsString={highlightHtmlCode(introductionSection, { language })}
            sanitizeLevel={SanitizeLevel.FORBID_SVG_MATHML}
          />
        )}
        {!isHunterAgent && defaultContext && (
          <FlagMessage className="sw:mb-4" variant="info">
            <FormattedMessage
              id="coding_rules.description_context.default_information"
              ignoreTag
              values={{ 0: String(defaultContext.displayName) }}
            />
          </FlagMessage>
        )}
        {!isHunterAgent && (
          <div className="sw:mb-4">
            {/* Changing this ToggleButton to the Echoes ToggleButtonGroup requires changing the one
                from RuleTabViewer, which is supposed to be Tabs. */}
            <ToggleButton
              label={formatMessage({ id: 'coding_rules.description_context.title' })}
              onChange={handleToggleContext}
              options={options}
              value={selectedContext.displayName}
            />

            {selectedContext.key !== OTHERS_KEY && (
              <h2>
                <FormattedMessage
                  id="coding_rules.description_context.subtitle"
                  ignoreTag
                  values={{ 0: String(selectedContext.displayName) }}
                />
              </h2>
            )}
          </div>
        )}
        {selectedContext.key === OTHERS_KEY ? (
          <OtherContextOption />
        ) : (
          <HighlightedCode
            htmlAsString={highlightHtmlCode(selectedContext.content, { language })}
            sanitizeLevel={SanitizeLevel.FORBID_SVG_MATHML}
          />
        )}
      </StyledHtmlFormatter>
    );
  }

  return (
    <StyledHtmlFormatter
      className={className}
      ref={(node: HTMLDivElement) => {
        applyCodeDifferences(node);
        enforceMinHeadingLevel(node, minHeadingLevel);
      }}
    >
      {isDefined(introductionSection) && (
        <HighlightedCode
          className="rule-desc"
          htmlAsString={highlightHtmlCode(introductionSection, { language })}
          sanitizeLevel={SanitizeLevel.FORBID_SVG_MATHML}
        />
      )}

      <HighlightedCode
        htmlAsString={highlightHtmlCode(sections[0].content, { language })}
        sanitizeLevel={SanitizeLevel.FORBID_SVG_MATHML}
      />
    </StyledHtmlFormatter>
  );
}

const StyledHtmlFormatter = styled(HtmlFormatter)`
  margin-top: 1.5rem;
  margin-bottom: 1.5rem;

  .code-difference-container {
    flex-direction: column;
    width: fit-content;
    min-width: 100%;
  }

  .code-difference-scrollable {
    background-color: ${cssVar('color-background-neutral-subtle-default')};
    border: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
    border-radius: 0.5rem;
    padding: 1.5rem;
    overflow-x: auto;
  }

  .code-difference-scrollable .code-added,
  .code-difference-scrollable .code-removed {
    padding-left: 1.5rem;
    margin-left: -1.5rem;
    padding-right: 1.5rem;
    margin-right: -1.5rem;
    border-radius: 0;
  }

  .code-difference-scrollable .code-added {
    background-color: var(--code-viewer-covered-underline-background);
  }

  .code-difference-scrollable .code-removed {
    background-color: var(--code-viewer-uncovered-underline-background);
  }

  a:has(code) {
    padding-bottom: 0.125rem;
  }
`;
