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
  Heading,
  MessageInline,
  MessageVariety,
  Modal,
  ModalSize,
  Select,
  Text,
  TextArea,
  TextInput,
} from '@sonarsource/echoes-react';
import { SyntheticEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LabelValueSelectOption } from '~design-system';
import FormattingTips from '~shared/components/common/FormattingTips';
import { SafeHTMLInjection, SanitizeLevel } from '~shared/helpers/sanitize';
import {
  CodeAttribute,
  CodeAttributeCategory,
  SoftwareQualityImpact,
} from '~shared/types/clean-code-taxonomy';
import { HttpStatus } from '~shared/types/request';
import { RuleDetails, RuleParameter, RuleStatus, RuleType } from '~shared/types/rules';
import IssueTypeIcon from '~sq-server-commons/components/icon-mappers/IssueTypeIcon';
import { RULE_STATUSES, RULE_TYPES } from '~sq-server-commons/helpers/constants';
import { csvEscape } from '~sq-server-commons/helpers/csv';

import { latinize } from '~sq-server-commons/helpers/strings';
import { useStandardExperienceModeQuery } from '~sq-server-commons/queries/mode';
import { useCreateRuleMutation, useUpdateRuleMutation } from '~sq-server-commons/queries/rules';
import { CustomRuleType } from '~sq-server-commons/types/types';
import {
  CleanCodeAttributeField,
  CleanCodeCategoryField,
  SoftwareQualitiesFields,
} from './CustomRuleFormFieldsCCT';

import { FormattedMessage, useIntl } from 'react-intl';
import { SeveritySelect } from '~shared/components/coding-rules/SeveritySelect';

interface Props {
  customRule?: RuleDetails;
  isOpen: boolean;
  onClose: () => void;
  templateRule: RuleDetails;
}

const FORM_ID = 'custom-rule-form';

export default function CustomRuleFormModal(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { customRule, templateRule, isOpen } = props;
  const { data: isStandardMode } = useStandardExperienceModeQuery();
  const [description, setDescription] = useState(customRule?.mdDesc ?? '');
  const [key, setKey] = useState(customRule?.key ?? '');
  const [keyModifiedByUser, setKeyModifiedByUser] = useState(false);
  const [name, setName] = useState(customRule?.name ?? '');
  const [params, setParams] = useState(getParams(customRule));
  const [reactivating, setReactivating] = useState(false);
  const [status, setStatus] = useState(customRule?.status ?? templateRule.status);
  const [ccCategory, setCCCategory] = useState<CodeAttributeCategory>(
    templateRule.cleanCodeAttributeCategory ?? CodeAttributeCategory.Consistent,
  );
  const [ccAttribute, setCCAttribute] = useState<CodeAttribute>(
    templateRule.cleanCodeAttribute ?? CodeAttribute.Conventional,
  );
  const [impacts, setImpacts] = useState<SoftwareQualityImpact[]>(templateRule?.impacts ?? []);
  const [standardSeverity, setStandardSeverity] = useState(
    customRule?.severity ?? templateRule.severity,
  );
  const [standardType, setStandardType] = useState(customRule?.type ?? templateRule.type);
  const [cctType, setCCTType] = useState<CustomRuleType>(
    standardType === 'SECURITY_HOTSPOT' ? CustomRuleType.SECURITY_HOTSPOT : CustomRuleType.ISSUE,
  );
  const customRulesSearchParams = {
    f: 'name,severity,params',
    template_key: templateRule.key,
  };
  const { mutate: updateRule, isPending: updatingRule } = useUpdateRuleMutation(
    customRulesSearchParams,
    props.onClose,
  );
  const { mutate: createRule, isPending: creatingRule } = useCreateRuleMutation(
    customRulesSearchParams,
    props.onClose,
    (response: Response) => {
      setReactivating(response.status === HttpStatus.Conflict);
    },
  );
  const warningRef = useRef<HTMLDivElement>(null);

  const submitting = updatingRule || creatingRule;
  const hasError =
    !isStandardMode && impacts.length === 0 && cctType !== CustomRuleType.SECURITY_HOTSPOT;
  const isDisabledInUpdate = submitting || customRule !== undefined;

  const submit = () => {
    const isSecurityHotspot =
      standardType === 'SECURITY_HOTSPOT' || cctType === CustomRuleType.SECURITY_HOTSPOT;
    const stringifiedParams = Object.keys(params)
      .map((key) => `${key}=${csvEscape(params[key])}`)
      .join(';');

    const ruleData = {
      name,
      status,
      markdownDescription: description,
    };

    const standardRule = {
      type: standardType,
      ...(isSecurityHotspot ? {} : { severity: standardSeverity }),
    };

    const cctRule = isSecurityHotspot
      ? { type: cctType as RuleType }
      : {
          cleanCodeAttribute: ccAttribute,
          impacts,
        };

    if (customRule) {
      updateRule({
        ...ruleData,
        ...(isStandardMode ? standardRule : cctRule),
        params: stringifiedParams,
        key: customRule.key,
      });
    } else if (reactivating) {
      updateRule({
        ...ruleData,
        ...(isStandardMode ? standardRule : cctRule),
        params: stringifiedParams,
        key: `${templateRule.repo}:${key}`,
      });
    } else {
      createRule({
        ...ruleData,
        impacts: [], // impacts are required in createRule
        ...(isStandardMode ? standardRule : cctRule),
        key: `${templateRule.repo}:${key}`,
        templateKey: templateRule.key,
        parameters: Object.entries(params).map(([key, value]) => ({ key, defaultValue: value })),
      });
    }
  };

  // If key changes, then most likely user did it to create a new rule instead of reactivating one
  useEffect(() => {
    setReactivating(false);
  }, [key]);

  // scroll to warning when it appears
  useEffect(() => {
    if (reactivating) {
      warningRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [reactivating]);

  const NameField = useMemo(
    () => (
      <TextInput
        autoFocus
        id="coding-rules-custom-rule-creation-name"
        isDisabled={submitting}
        isRequired
        label={formatMessage({ id: 'name' })}
        onChange={({ currentTarget: { value: name } }: SyntheticEvent<HTMLInputElement>) => {
          setName(name);
          setKey(keyModifiedByUser ? key : latinize(name).replace(/[^A-Za-z0-9]/g, '_'));
        }}
        type="text"
        value={name}
        width={FormFieldWidth.Full}
      />
    ),
    [key, keyModifiedByUser, name, submitting, formatMessage],
  );

  const KeyField = useMemo(
    () =>
      customRule ? (
        <div>
          <Heading as="h4">
            <FormattedMessage id="key" />
          </Heading>
          <span title={customRule.key}>{customRule.key}</span>
        </div>
      ) : (
        <TextInput
          id="coding-rules-custom-rule-creation-key"
          isDisabled={submitting}
          isRequired
          label={formatMessage({ id: 'key' })}
          onChange={(event: SyntheticEvent<HTMLInputElement>) => {
            setKey(event.currentTarget.value);
            setKeyModifiedByUser(true);
          }}
          type="text"
          value={key}
          width={FormFieldWidth.Full}
        />
      ),

    [customRule, key, submitting, formatMessage],
  );

  const DescriptionField = useMemo(
    () => (
      <div>
        <TextArea
          id="coding-rules-custom-rule-creation-html-description"
          isDisabled={submitting}
          isRequired
          label={formatMessage({ id: 'description' })}
          onChange={(event: SyntheticEvent<HTMLTextAreaElement>) => {
            setDescription(event.currentTarget.value);
          }}
          rows={5}
          value={description}
          width={FormFieldWidth.Full}
        />
        <FormattingTips />
      </div>
    ),
    [description, submitting, formatMessage],
  );

  const CCTIssueTypeField = useMemo(() => {
    const typeOptions = Object.values(CustomRuleType).map((value) => ({
      label: formatMessage({ id: `coding_rules.custom.type.option.${value}` }),
      value,
    }));

    return (
      <Select
        data={typeOptions}
        id="coding-rules-custom-rule-type"
        isDisabled={isDisabledInUpdate}
        isRequired
        isSearchable={false}
        label={formatMessage({ id: 'coding_rules.custom.type.label' })}
        onChange={(value) => (value ? setCCTType(value as CustomRuleType) : '')}
        value={typeOptions.find((s) => s.value === cctType)?.value}
      />
    );
  }, [cctType, isDisabledInUpdate, formatMessage]);

  const StatusField = useMemo(() => {
    const statusesOptions = RULE_STATUSES.map((status) => ({
      label: formatMessage({ id: ['rules.status', status].join('.') }),
      value: status,
    }));

    return (
      <Select
        aria-labelledby="coding-rules-custom-rule-status"
        data={statusesOptions}
        id="coding-rules-custom-rule-status"
        isDisabled={submitting}
        isRequired
        isSearchable={false}
        label={formatMessage({ id: 'coding_rules.filters.status' })}
        onChange={(value) => {
          if (value) {
            setStatus(value as RuleStatus);
          }
        }}
        value={statusesOptions.find((s) => s.value === status)?.value}
      />
    );
  }, [status, submitting, formatMessage]);

  const StandardTypeField = useMemo(() => {
    const ruleTypeOption: LabelValueSelectOption<RuleType>[] = RULE_TYPES.map((type) => ({
      label: formatMessage({ id: ['issue.type', type].join('.') }),
      value: type,
      prefix: <IssueTypeIcon type={type} />,
    }));
    return (
      <Select
        data={ruleTypeOption}
        id="coding-rules-custom-rule-type"
        isDisabled={isDisabledInUpdate}
        isNotClearable
        isSearchable={false}
        label={formatMessage({ id: 'type' })}
        onChange={(value) => {
          setStandardType(value as RuleType);
        }}
        value={ruleTypeOption.find((t) => t.value === standardType)?.value}
        valueIcon={<IssueTypeIcon type={standardType} />}
      />
    );
  }, [isDisabledInUpdate, standardType, formatMessage]);

  const StandardSeverityField = useMemo(
    () => (
      <SeveritySelect
        id="coding-rules-severity-select"
        isDisabled={submitting}
        label={formatMessage({ id: 'severity' })}
        onChange={(value) => {
          setStandardSeverity(value);
        }}
        recommendedSeverity={customRule?.severity ? undefined : templateRule.severity}
        severity={standardSeverity}
      />
    ),
    [customRule?.severity, standardSeverity, submitting, templateRule.severity, formatMessage],
  );

  const handleParameterChange = useCallback(
    (event: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = event.currentTarget;
      setParams({ ...params, [name]: value });
    },
    [params],
  );

  const renderParameterField = useCallback(
    (param: RuleParameter) => {
      // Gets the actual value from params from the state.
      // Without it, we have an issue with string 'constructor' as key
      const actualValue = new Map(Object.entries(params)).get(param.key) ?? '';

      return (
        <div key={param.key}>
          {param.type === 'TEXT' ? (
            <TextArea
              id={`coding-rule-custom-rule-${param.key}`}
              isDisabled={submitting}
              label={param.key}
              name={param.key}
              onChange={handleParameterChange}
              placeholder={param.defaultValue}
              rows={3}
              value={actualValue}
              width={FormFieldWidth.Full}
            />
          ) : (
            <TextInput
              id={`coding-rule-custom-rule-${param.key}`}
              isDisabled={submitting}
              label={param.key}
              name={param.key}
              onChange={handleParameterChange}
              placeholder={param.defaultValue}
              type="text"
              value={actualValue}
              width={FormFieldWidth.Full}
            />
          )}

          {param.htmlDesc !== undefined && (
            <SafeHTMLInjection
              htmlAsString={param.htmlDesc}
              sanitizeLevel={SanitizeLevel.FORBID_SVG_MATHML}
            >
              <Text isSubtle />
            </SafeHTMLInjection>
          )}
        </div>
      );
    },
    [params, submitting, handleParameterChange],
  );

  const { params: templateParams = [] } = templateRule;
  const header = customRule
    ? formatMessage({ id: 'coding_rules.update_custom_rule' })
    : formatMessage({ id: 'coding_rules.create_custom_rule' });
  let buttonText = formatMessage({ id: customRule ? 'save' : 'create' });
  if (reactivating) {
    buttonText = formatMessage({ id: 'coding_rules.reactivate' });
  }

  return (
    <Modal
      content={
        <Form
          className="sw:flex sw:flex-col sw:justify-stretch sw:pb-4"
          id={FORM_ID}
          onSubmit={(event: SyntheticEvent<HTMLFormElement>) => {
            event.preventDefault();
            submit();
          }}
        >
          {reactivating && (
            <div ref={warningRef}>
              <MessageInline
                className="sw:mb-6"
                data-testid="coding-rules-reactivate"
                variety={MessageVariety.Warning}
              >
                <FormattedMessage id="coding_rules.reactivate.help" />
              </MessageInline>
            </div>
          )}

          {NameField}
          {KeyField}
          {isStandardMode && (
            <>
              {StandardTypeField}
              {standardType !== 'SECURITY_HOTSPOT' && StandardSeverityField}
            </>
          )}
          {!isStandardMode && (
            <>
              {CCTIssueTypeField}
              {cctType !== 'SECURITY_HOTSPOT' && (
                <>
                  <div className="sw:flex sw:justify-between sw:gap-6">
                    <CleanCodeCategoryField
                      disabled={isDisabledInUpdate}
                      onChange={setCCCategory}
                      value={ccCategory}
                    />
                    <CleanCodeAttributeField
                      category={ccCategory}
                      disabled={isDisabledInUpdate}
                      onChange={setCCAttribute}
                      value={ccAttribute}
                    />
                  </div>
                  <SoftwareQualitiesFields
                    disabled={submitting}
                    error={hasError}
                    onChange={setImpacts}
                    qualityUpdateDisabled={isDisabledInUpdate}
                    value={impacts}
                  />
                </>
              )}
            </>
          )}
          {StatusField}
          {DescriptionField}
          {templateParams.map(renderParameterField)}
        </Form>
      }
      isOpen={isOpen}
      onOpenChange={props.onClose}
      primaryButton={
        <Button
          form={FORM_ID}
          isDisabled={submitting || hasError}
          type="submit"
          variety={ButtonVariety.Primary}
        >
          {buttonText}
        </Button>
      }
      secondaryButton={
        <Button onClick={props.onClose} variety={ButtonVariety.Default}>
          <FormattedMessage id="cancel" />
        </Button>
      }
      size={ModalSize.Wide}
      title={header}
    />
  );
}

function getParams(customRule?: RuleDetails) {
  const params: Record<string, string> = {};

  if (customRule?.params) {
    for (const param of customRule.params) {
      params[param.key] = param.defaultValue ?? '';
    }
  }

  return params;
}
