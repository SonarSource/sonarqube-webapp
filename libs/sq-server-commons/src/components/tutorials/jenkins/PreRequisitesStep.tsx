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

import { Link, MessageCallout, MessageVariety, Text } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { TutorialStep } from '../../../design-system';
import { DocLink } from '../../../helpers/doc-links';
import { useDocUrl } from '../../../helpers/docs';

import { AlmKeys } from '../../../types/alm-settings';
import SentenceWithHighlights from '../components/SentenceWithHighlights';

export interface PreRequisitesStepProps {
  alm: AlmKeys;
  branchesEnabled: boolean;
}

export default function PreRequisitesStep(props: Readonly<PreRequisitesStepProps>) {
  const { formatMessage } = useIntl();

  const { alm, branchesEnabled } = props;

  const docUrl = useDocUrl(DocLink.CIJenkins);

  return (
    <TutorialStep title={formatMessage({ id: 'onboarding.tutorial.with.jenkins.prereqs.title' })}>
      <MessageCallout className="sw:mb-4" variety={MessageVariety.Warning}>
        <span>
          <SentenceWithHighlights
            highlightKeys={['installed', 'configured']}
            translationKey="onboarding.tutorial.with.jenkins.prereqs.intro"
          />
        </span>
      </MessageCallout>
      <Text as="div">
        <ul className="sw:mb-4">
          {branchesEnabled && (
            <li>
              <FormattedMessage
                id={['onboarding.tutorial.with.jenkins.prereqs.plugins.branch_source', alm].join(
                  '.',
                )}
              />
            </li>
          )}
          {!branchesEnabled && alm === AlmKeys.GitLab && (
            <li>
              <FormattedMessage id="onboarding.tutorial.with.jenkins.prereqs.plugins.gitlab_plugin" />
            </li>
          )}
          <li>
            <FormattedMessage id="onboarding.tutorial.with.jenkins.prereqs.plugins.sonar_scanner" />
          </li>
        </ul>
        <p className="sw:mb-4">
          <FormattedMessage
            id="onboarding.tutorial.with.jenkins.prereqs.step_by_step_guide"
            values={{
              link: (
                <Link enableOpenInNewTab to={docUrl}>
                  <FormattedMessage id="onboarding.tutorial.with.jenkins.prereqs.step_by_step_guide.link" />
                </Link>
              ),
            }}
          />
        </p>
        <p className="sw:mb-4">
          <FormattedMessage id="onboarding.tutorial.with.jenkins.prereqs.following_are_recommendations" />
        </p>
      </Text>
    </TutorialStep>
  );
}
