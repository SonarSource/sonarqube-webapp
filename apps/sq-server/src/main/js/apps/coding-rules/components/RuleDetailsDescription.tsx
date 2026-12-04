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
  Button,
  ButtonVariety,
  Form,
  FormFieldWidth,
  Spinner,
  TextArea,
} from '@sonarsource/echoes-react';
import * as React from 'react';
import { HighlightedCode } from '~shared/components/code-snippet/HighlightedCode';
import FormattingTips from '~shared/components/common/FormattingTips';
import { SanitizeLevel } from '~shared/helpers/sanitize';
import { RuleDetails } from '~shared/types/rules';
import RuleTabViewer from '~sq-server-commons/components/rules/RuleTabViewer';
import { highlightHtmlCode } from '~sq-server-commons/helpers/highlightHtmlCode';

import { useUpdateRuleMutation } from '~sq-server-commons/queries/rules';
import RemoveExtendedDescriptionModal from './RemoveExtendedDescriptionModal';

import { FormattedMessage, useIntl } from 'react-intl';
import { HtmlFormatter } from '~shared/components/typography/HtmlFormatter';

interface Props {
  canWrite: boolean | undefined;
  ruleDetails: RuleDetails;
}

export default function RuleDetailsDescription(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { ruleDetails, canWrite } = props;
  const [description, setDescription] = React.useState('');
  const [descriptionForm, setDescriptionForm] = React.useState(false);
  const [removeDescriptionModal, setDescriptionModal] = React.useState(false);

  const { mutate: updateRule, isPending: updatingRule } = useUpdateRuleMutation(undefined, () => {
    setDescriptionForm(false);
  });

  const updateDescription = (text = '') => {
    updateRule({
      key: ruleDetails.key,
      markdown_note: text,
    });
  };

  const renderExtendedDescription = () => (
    <div id="coding-rules-detail-description-extra">
      {ruleDetails.htmlNote !== undefined && (
        <HtmlFormatter className="sw:my-6">
          <HighlightedCode
            htmlAsString={highlightHtmlCode(ruleDetails.htmlNote, { language: ruleDetails.lang })}
            sanitizeLevel={SanitizeLevel.USER_INPUT}
          />
        </HtmlFormatter>
      )}

      <div className="sw:my-6">
        {canWrite && (
          <Button
            onClick={() => {
              setDescription(ruleDetails.mdNote ?? '');
              setDescriptionForm(true);
            }}
          >
            <FormattedMessage id="coding_rules.extend_description" />
          </Button>
        )}
      </div>
    </div>
  );

  const renderForm = () => (
    <Form
      aria-label={formatMessage({ id: 'coding_rules.detail.extend_description.form' })}
      className="sw:my-6"
      onSubmit={(event: React.SyntheticEvent<HTMLFormElement>) => {
        event.preventDefault();
        updateDescription(description);
      }}
    >
      <TextArea
        aria-label={formatMessage({ id: 'coding_rules.extend_description' })}
        className="sw:mb-2 sw:resize-y"
        id="coding-rules-detail-extend-description-text"
        onChange={({ currentTarget: { value } }: React.SyntheticEvent<HTMLTextAreaElement>) => {
          setDescription(value);
        }}
        rows={4}
        value={description}
        width={FormFieldWidth.Full}
      />

      <div className="sw:flex sw:items-center sw:justify-between">
        <div className="sw:flex sw:items-center">
          <Button
            id="coding-rules-detail-extend-description-submit"
            isLoading={updatingRule}
            type="submit"
            variety={ButtonVariety.Primary}
          >
            <FormattedMessage id="save" />
          </Button>

          {ruleDetails.mdNote !== undefined && (
            <>
              <Button
                className="sw:ml-2"
                id="coding-rules-detail-extend-description-remove"
                isLoading={updatingRule}
                onClick={() => {
                  setDescriptionModal(true);
                }}
                variety={ButtonVariety.DangerOutline}
              >
                <FormattedMessage id="remove" />
              </Button>
              {removeDescriptionModal && (
                <RemoveExtendedDescriptionModal
                  onCancel={() => {
                    setDescriptionModal(false);
                  }}
                  onSubmit={() => {
                    setDescriptionModal(false);
                    updateDescription();
                  }}
                />
              )}
            </>
          )}

          <Button
            className="sw:ml-2"
            id="coding-rules-detail-extend-description-cancel"
            isLoading={updatingRule}
            onClick={() => {
              setDescriptionForm(false);
            }}
          >
            <FormattedMessage id="cancel" />
          </Button>

          <Spinner className="sw:ml-2" isLoading={updatingRule} />
        </div>

        <FormattingTips />
      </div>
    </Form>
  );

  return (
    <div className="js-rule-description">
      <RuleTabViewer ruleDetails={ruleDetails} />

      {ruleDetails.isExternal && (
        <div className="coding-rules-detail-description rule-desc markdown">
          <FormattedMessage
            id="issue.external_issue_description"
            ignoreTag
            values={{ 0: String(ruleDetails.name) }}
          />
        </div>
      )}

      {!ruleDetails.templateKey && (
        <div className="sw:mt-6">
          {!descriptionForm && renderExtendedDescription()}
          {descriptionForm && canWrite && renderForm()}
        </div>
      )}
    </div>
  );
}
