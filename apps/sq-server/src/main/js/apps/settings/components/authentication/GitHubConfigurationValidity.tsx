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
  IconCheckCircle,
  IconError,
  IconQuestionMark,
  Link,
  MessageInline,
  MessageVariety,
  Text,
} from '@sonarsource/echoes-react';
import { useEffect, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Modal } from '~design-system';

import { useCheckGitHubConfigQuery } from '~sq-server-commons/queries/identity-provider/github';
import { GitHubProvisioningStatus } from '~sq-server-commons/types/provisioning';
import TestConfiguration from './TestConfiguration';

const intlPrefix = 'settings.authentication.github.configuration.validation';

function ValidityIcon({ valid }: { valid: boolean }) {
  const { formatMessage } = useIntl();

  return valid ? (
    <IconCheckCircle aria-label={formatMessage({ id: `${intlPrefix}.details.valid_label` })} />
  ) : (
    <IconError aria-label={formatMessage({ id: `${intlPrefix}.details.invalid_label` })} />
  );
}

interface Props {
  isAutoProvisioning: boolean;
  selectedOrganizations: string[];
}

export default function GitHubConfigurationValidity({
  isAutoProvisioning,
  selectedOrganizations,
}: Props) {
  const { formatMessage } = useIntl();

  const [openDetails, setOpenDetails] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [alertVariant, setAlertVariant] = useState<`${MessageVariety}`>('info');
  const { data, isFetching, refetch } = useCheckGitHubConfigQuery(true);
  const modalHeader = formatMessage({ id: `${intlPrefix}.details.title` });

  const applicationField = isAutoProvisioning ? 'autoProvisioning' : 'jit';

  const isValidApp =
    data?.application[applicationField].status === GitHubProvisioningStatus.Success;

  const failedOrgs = selectedOrganizations.filter((o) => {
    return !data?.installations.find((i) => i.organization === o);
  });

  useEffect(() => {
    const invalidOrgs =
      isValidApp && data
        ? data.installations.filter(
            (org) => org[applicationField].status === GitHubProvisioningStatus.Failed,
          )
        : [];

    const invalidOrgsMessages = invalidOrgs.map((org) =>
      formatMessage(
        { id: `${intlPrefix}.invalid_org` },
        { 0: String(org.organization), 1: String(org[applicationField].errorMessage ?? '') },
        { ignoreTag: true },
      ),
    );

    if (isValidApp && invalidOrgs.length === 0) {
      setMessages([
        formatMessage(
          { id: `${intlPrefix}.valid${data.installations.length === 1 ? '_one' : ''}` },
          {
            0: String(
              formatMessage({
                id: `settings.authentication.github.form.provisioning_with_github_short.${applicationField}`,
              }),
            ),
            1: String(
              data.installations.length === 1
                ? data.installations[0].organization
                : data.installations.length,
            ),
          },
          { ignoreTag: true },
        ),
      ]);
      setAlertVariant('success');
    } else if (isValidApp && !isAutoProvisioning) {
      setMessages([formatMessage({ id: `${intlPrefix}.valid.short` }), ...invalidOrgsMessages]);
      setAlertVariant('warning');
    } else {
      setMessages([
        formatMessage(
          { id: `${intlPrefix}.invalid` },
          { 0: String(data?.application[applicationField].errorMessage ?? '') },
          { ignoreTag: true },
        ),
        ...invalidOrgsMessages,
      ]);
      setAlertVariant('danger');
    }
  }, [isFetching, isValidApp, isAutoProvisioning, applicationField, data, formatMessage]);

  const message = (
    <div className="sw:flex sw:items-center">
      <div>
        {messages.map((msg) => (
          <p key={msg}>{msg}</p>
        ))}
      </div>
      <div>
        <Link
          className="sw:mx-2 sw:whitespace-nowrap sw:text-center"
          highlight="current-color"
          onClick={() => {
            if (!isFetching) {
              setOpenDetails(true);
            }
          }}
        >
          <FormattedMessage id={`${intlPrefix}.details`} />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <TestConfiguration
        flagMessageContent={message}
        flagMessageLabel={messages[0] ?? ''}
        flagMessageVariant={alertVariant}
        loading={isFetching}
        onTestConf={() => refetch()}
      />

      {openDetails && (
        <Modal
          body={
            <>
              {isValidApp ? (
                <MessageInline className="sw:w-full sw:mb-2" variety="success">
                  <FormattedMessage id={`${intlPrefix}.valid.short`} />
                </MessageInline>
              ) : (
                <MessageInline className="sw:w-full sw:mb-2" variety="danger">
                  <FormattedMessage
                    id={`${intlPrefix}.invalid`}
                    ignoreTag
                    values={{ 0: String(data?.application[applicationField].errorMessage ?? '') }}
                  />
                </MessageInline>
              )}
              <Text as="ul" className="sw:list-none sw:max-w-full sw:pl-5 sw:m-0">
                {data?.installations.map((inst) => (
                  <li className="sw:flex sw:items-center" key={inst.organization}>
                    <ValidityIcon
                      valid={inst[applicationField].status === GitHubProvisioningStatus.Success}
                    />
                    <div>
                      <span className="sw:ml-2">{inst.organization}</span>
                      {inst[applicationField].status === GitHubProvisioningStatus.Failed && (
                        <span> - {inst[applicationField].errorMessage}</span>
                      )}
                    </div>
                  </li>
                ))}
                {failedOrgs.map((fo) => (
                  <li className="sw:flex sw:items-center" key={fo}>
                    <IconQuestionMark />
                    <Text className="sw:ml-2" isSubtle>
                      <FormattedMessage
                        id={`${intlPrefix}.details.org_not_found`}
                        ignoreTag
                        values={{ 0: String(fo) }}
                      />
                    </Text>
                  </li>
                ))}
              </Text>
            </>
          }
          headerTitle={modalHeader}
          onClose={() => {
            setOpenDetails(false);
          }}
          secondaryButtonLabel={formatMessage({ id: 'close' })}
        />
      )}
    </>
  );
}
