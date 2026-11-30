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

import { Languages } from '~shared/types/languages';
import withLanguages from '../../../context/languages/withLanguages';
import { Component } from '../../../types/types';
import BuildConfigSelection from '../components/BuildConfigSelection';
import { ScannerAutoConfigStep } from '../components/ScannerAutoConfigStep';
import { TutorialConfig, TutorialModes } from '../types';
import { useIsScannerAutoConfigEnabled } from '../useScannerAutoConfig';
import AnalysisCommand from './commands/AnalysisCommand';

interface BranchesAnalysisStepProps {
  component: Component;
  config: TutorialConfig;
  languages: Languages;
  setConfig: (config: TutorialConfig) => void;
}

function BranchAnalysisStepContent(props: BranchesAnalysisStepProps) {
  const { config, setConfig, component, languages } = props;
  const { isEnabled, isLoading } = useIsScannerAutoConfigEnabled(component, config.buildTool);

  return (
    <>
      <BuildConfigSelection
        ci={TutorialModes.AzurePipelines}
        config={config}
        onSetConfig={setConfig}
        supportCFamily={Boolean(languages.c)}
      />
      <ScannerAutoConfigStep buildTool={config.buildTool} component={component} />

      {!isLoading && (
        <AnalysisCommand
          config={config}
          isScannerAutoConfigEnabled={isEnabled}
          projectKey={component.key}
          projectName={component.name}
        />
      )}
    </>
  );
}

export default withLanguages(BranchAnalysisStepContent);
