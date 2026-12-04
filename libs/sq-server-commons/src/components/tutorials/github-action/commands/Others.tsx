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
import * as React from 'react';
import { NumberedListItem } from '../../../../design-system';

import { Component } from '../../../../types/types';
import CreateYmlFile from '../../components/CreateYmlFile';
import DefaultProjectKey from '../../components/DefaultProjectKey';
import RenderOptions from '../../components/RenderOptions';
import { OSs } from '../../types';
import { generateGitHubActionsYaml } from '../utils';
import MonorepoDocLinkFallback from './MonorepoDocLinkFallback';

export interface OthersProps {
  branchesEnabled?: boolean;
  buildSteps: string;
  component: Component;
  mainBranchName: string;
  monorepo?: boolean;
}

function otherYamlSteps(buildSteps: string, branchesEnabled: boolean) {
  let output =
    buildSteps +
    `
      - uses: SonarSource/sonarqube-scan-action@70bad232163b09d998ea0707ee80c0ec80798c16 # v8.5.1
        env:
          SONAR_TOKEN: \${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: \${{ secrets.SONAR_HOST_URL }}
      # If you wish to fail your job when the Quality Gate is red, uncomment the
      # following lines. This would typically be used to fail a deployment.`;

  if (branchesEnabled) {
    output += `
      # We do not recommend to use this in a pull request. Prefer using pull request
      # decoration instead.`;
  }

  output += `
      # - uses: SonarSource/sonarqube-quality-gate-action@cf038b0e0cdecfa9e56c198bbb7d21d751d62c3b # v1.2.0
      #   timeout-minutes: 5
      #   env:
      #     SONAR_TOKEN: \${{ secrets.SONAR_TOKEN }}`;

  return output;
}

export default function Others(props: OthersProps) {
  const { formatMessage } = useIntl();

  const runsOn = {
    [OSs.Linux]: 'ubuntu-latest',
    [OSs.MacOS]: 'macos-latest',
    [OSs.Windows]: 'windows-latest',
  };

  const { component, branchesEnabled, mainBranchName, monorepo, buildSteps } = props;
  const [os, setOs] = React.useState<OSs>(OSs.Linux);

  return (
    <>
      <DefaultProjectKey component={component} monorepo={monorepo} />
      <NumberedListItem>
        <span>
          <FormattedMessage id="onboarding.build.other.os" />
        </span>
        <RenderOptions
          checked={os}
          label={formatMessage({ id: 'onboarding.build.other.os' })}
          onCheck={(value: OSs) => {
            setOs(value);
          }}
          optionLabelKey="onboarding.build.other.os"
          options={Object.values(OSs)}
        />
      </NumberedListItem>
      {monorepo ? (
        <MonorepoDocLinkFallback />
      ) : (
        <CreateYmlFile
          yamlFileName=".github/workflows/build.yml"
          yamlTemplate={generateGitHubActionsYaml(
            mainBranchName,
            !!branchesEnabled,
            runsOn[os],
            otherYamlSteps(buildSteps, !!branchesEnabled),
          )}
        />
      )}
    </>
  );
}
