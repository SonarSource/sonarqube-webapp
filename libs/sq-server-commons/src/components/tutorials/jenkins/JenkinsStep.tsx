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
import * as React from 'react';
import { NumberedList, NumberedListItem, TutorialStep } from '../../../design-system';

import { Component } from '../../../types/types';
import { withCLanguageFeature } from '../../hoc/withCLanguageFeature';
import BuildConfigSelection from '../components/BuildConfigSelection';
import { ScannerAutoConfigStep } from '../components/ScannerAutoConfigStep';
import { BuildTools, TutorialConfig, TutorialModes } from '../types';
import { useIsScannerAutoConfigEnabled } from '../useScannerAutoConfig';
import CFamily from './buildtool-steps/CFamily';
import DotNet from './buildtool-steps/DotNet';
import Gradle from './buildtool-steps/Gradle';
import Maven from './buildtool-steps/Maven';
import Other from './buildtool-steps/Other';

const BUILDTOOL_COMPONENT_MAP: {
  [x in BuildTools]: React.ComponentType<React.PropsWithChildren<LanguageProps>>;
} = {
  [BuildTools.Maven]: Maven,
  [BuildTools.Gradle]: Gradle,
  [BuildTools.DotNet]: DotNet,
  [BuildTools.Cpp]: CFamily,
  [BuildTools.ObjectiveC]: CFamily,
  [BuildTools.Dart]: Other,
  [BuildTools.Other]: Other,
  [BuildTools.JsTs]: Other,
  [BuildTools.Python]: Other,
  [BuildTools.Rust]: Other,
};

export interface LanguageProps {
  baseUrl: string;
  component: Component;
  config: TutorialConfig;
}

interface JenkinsfileStepProps {
  baseUrl: string;
  component: Component;
  hasCLanguageFeature: boolean;
  setDone: (done: boolean) => void;
}

function JenkinsStep(props: Readonly<JenkinsfileStepProps>) {
  const { formatMessage } = useIntl();

  const { component, hasCLanguageFeature, baseUrl, setDone } = props;

  const [config, setConfig] = React.useState<TutorialConfig>({});

  React.useEffect(() => {
    setDone(Boolean(config.buildTool));
  }, [config.buildTool, setDone]);

  const { isEnabled: isScannerAutoConfigEnabled, isLoading } = useIsScannerAutoConfigEnabled(
    component,
    config.buildTool,
  );

  let BuildToolComponent;
  if (!isLoading && config.buildTool) {
    BuildToolComponent = isScannerAutoConfigEnabled
      ? Other
      : BUILDTOOL_COMPONENT_MAP[config.buildTool];
  }

  return (
    <TutorialStep
      title={formatMessage({ id: 'onboarding.tutorial.with.jenkins.jenkinsfile.title' })}
    >
      <NumberedList>
        <NumberedListItem>
          <BuildConfigSelection
            ci={TutorialModes.Jenkins}
            config={config}
            onSetConfig={setConfig}
            supportCFamily={hasCLanguageFeature}
          />
          <ScannerAutoConfigStep buildTool={config.buildTool} component={component} />
        </NumberedListItem>
        {BuildToolComponent && (
          <BuildToolComponent baseUrl={baseUrl} component={component} config={config} />
        )}
      </NumberedList>
    </TutorialStep>
  );
}

export default withCLanguageFeature(JenkinsStep);
