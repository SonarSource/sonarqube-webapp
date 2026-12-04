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

import { Text } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { CodeSnippet, NumberedListItem } from '../../../design-system';

import LabelActionPair from '../components/LabelActionPair';
import SentenceWithHighlights from '../components/SentenceWithHighlights';

export interface WebhookStepGitLabProps {
  branchesEnabled: boolean;
}

export default function WebhookStepGitLab({ branchesEnabled }: WebhookStepGitLabProps) {
  const { formatMessage } = useIntl();

  return (
    <>
      <NumberedListItem>
        <FormattedMessage
          id="onboarding.tutorial.with.jenkins.webhook.step1.sentence"
          values={{
            link: formatMessage({
              id: 'onboarding.tutorial.with.jenkins.webhook.gitlab.step1.link',
            }),
          }}
        />
        <Text as="ul" className="sw:max-w-full sw:ml-6">
          {branchesEnabled ? (
            <li>
              <p>
                <LabelActionPair translationKey="onboarding.tutorial.with.jenkins.webhook.gitlab.step1.url_with_branches" />
              </p>
              <CodeSnippet
                className="sw:p-4"
                isOneLine
                snippet="***JENKINS_SERVER_URL***/gitlab-webhook/post"
              />
            </li>
          ) : (
            <>
              <li>
                <LabelActionPair translationKey="onboarding.tutorial.with.jenkins.webhook.gitlab.step1.url_no_branches" />
              </li>
              <li>
                <LabelActionPair translationKey="onboarding.tutorial.with.jenkins.webhook.gitlab.step1.secret_token" />
              </li>
            </>
          )}
        </Text>
      </NumberedListItem>
      <NumberedListItem>
        <SentenceWithHighlights
          highlightKeys={['trigger']}
          translationKey="onboarding.tutorial.with.jenkins.webhook.gitlab.step2"
        />
        <Text as="ul" className="sw:max-w-full sw:ml-6">
          <li>
            <strong>
              <FormattedMessage id="onboarding.tutorial.with.jenkins.webhook.gitlab.step2.repo" />
            </strong>
          </li>
          {branchesEnabled && (
            <li>
              <strong>
                <FormattedMessage id="onboarding.tutorial.with.jenkins.webhook.gitlab.step2.mr" />
              </strong>
            </li>
          )}
        </Text>
      </NumberedListItem>
      <NumberedListItem>
        <SentenceWithHighlights
          highlightKeys={['add_webhook']}
          translationKey="onboarding.tutorial.with.jenkins.webhook.gitlab.step3"
        />
      </NumberedListItem>
    </>
  );
}
