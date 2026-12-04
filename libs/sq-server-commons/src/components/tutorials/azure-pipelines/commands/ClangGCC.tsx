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
import { Text } from '@sonarsource/echoes-react';
import * as React from 'react';
import { CodeSnippet, NumberedList, NumberedListItem } from '../../../../design-system';

import { getHostUrl } from '../../../../helpers/urls';
import { CompilationInfo } from '../../components/CompilationInfo';
import GithubCFamilyExampleRepositories from '../../components/GithubCFamilyExampleRepositories';
import RenderOptions from '../../components/RenderOptions';
import SentenceWithHighlights from '../../components/SentenceWithHighlights';
import { Arch, AutoConfig, BuildTools, OSs, TutorialConfig, TutorialModes } from '../../types';
import { getBuildWrapperExecutableLinux, getBuildWrapperFolderLinux } from '../../utils';
import AlertClassicEditor from './AlertClassicEditor';
import Other from './Other';
import PrepareAnalysisCommand, { PrepareType } from './PrepareAnalysisCommand';
import PublishSteps from './PublishSteps';

export interface ClangGCCProps {
  config: TutorialConfig;
  projectKey: string;
}

type OsConstant = {
  [key in OSs]: {
    highlightScriptKey: string;
    script: string;
    scriptBuild: string;
  };
};

export default function ClangGCC(props: ClangGCCProps) {
  const { formatMessage } = useIntl();

  const { config, projectKey } = props;
  const [os, setOs] = React.useState<OSs>(OSs.Linux);
  const [arch, setArch] = React.useState<Arch>(Arch.X86_64);
  const host = getHostUrl();

  const codeSnippetDownload: OsConstant = {
    [OSs.Linux]: {
      script: `curl '${host}/static/cpp/${getBuildWrapperFolderLinux(arch)}.zip' --output build-wrapper.zip
unzip build-wrapper.zip`,
      highlightScriptKey:
        'onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_wrapper.ccpp.nix',
      scriptBuild: `./${getBuildWrapperFolderLinux(arch)}/${getBuildWrapperExecutableLinux(arch)} --out-dir bw-output <your build command here>`,
    },
    [OSs.Windows]: {
      script: `Invoke-WebRequest -Uri '${host}/static/cpp/build-wrapper-win-x86.zip' -OutFile 'build-wrapper.zip'
Expand-Archive -Path 'build-wrapper.zip' -DestinationPath '.'`,
      highlightScriptKey:
        'onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_wrapper.ccpp.win',
      scriptBuild:
        'build-wrapper-win-x86/build-wrapper-win-x86-64.exe --out-dir bw-output <your build command here>',
    },
    [OSs.MacOS]: {
      script: `curl '${host}/static/cpp/build-wrapper-macosx-x86.zip' --output build-wrapper.zip
unzip build-wrapper.zip`,
      highlightScriptKey:
        'onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_wrapper.ccpp.nix',
      scriptBuild:
        './build-wrapper-macosx-x86/build-wrapper-macosx-x86 --out-dir bw-output <your build command here>',
    },
  };

  if (config.buildTool === BuildTools.Cpp && config.autoConfig === AutoConfig.Automatic) {
    return <Other projectKey={projectKey} />;
  }

  return (
    <>
      <div className="sw:mt-4">
        <FormattedMessage id="onboarding.tutorial.with.azure_pipelines.os" />
      </div>
      <RenderOptions
        checked={os}
        label={formatMessage({ id: 'onboarding.tutorial.with.azure_pipelines.os' })}
        onCheck={(value: OSs) => {
          setOs(value);
        }}
        optionLabelKey="onboarding.build.other.os"
        options={Object.values(OSs)}
      />
      {os === OSs.Linux && (
        <>
          <div className="sw:mt-4">
            <FormattedMessage id="onboarding.tutorial.with.azure_pipelines.architecture" />
          </div>
          <RenderOptions
            checked={arch}
            label={formatMessage({ id: 'onboarding.tutorial.with.azure_pipelines.architecture' })}
            onCheck={(value: Arch) => {
              setArch(value);
            }}
            optionLabelKey="onboarding.build.other.architecture"
            options={[Arch.X86_64, Arch.Arm64]}
          />
        </>
      )}

      <GithubCFamilyExampleRepositories
        ci={TutorialModes.AzurePipelines}
        className="sw:mt-4 sw:w-abs-600"
        os={os}
      />
      <AlertClassicEditor />
      <NumberedList className="sw:mt-4">
        <NumberedListItem>
          <SentenceWithHighlights
            highlightKeys={['pipeline']}
            highlightPrefixKeys="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.prepare"
            translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_wrapper.ccpp"
          />
          <Text as="ul" className="sw:max-w-full sw:ml-6 sw:mt-2">
            <li>
              <SentenceWithHighlights
                highlightKeys={['task', 'inline']}
                highlightPrefixKeys={codeSnippetDownload[os].highlightScriptKey}
                translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_wrapper.ccpp.script"
              />
              <CodeSnippet className="sw:p-6" snippet={codeSnippetDownload[os].script} />
            </li>
          </Text>
        </NumberedListItem>

        <NumberedListItem>
          <SentenceWithHighlights
            highlightKeys={['task', 'before']}
            highlightPrefixKeys="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.prepare"
            translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.prepare.ccpp"
          />
          <PrepareAnalysisCommand
            buildTool={BuildTools.Cpp}
            kind={PrepareType.StandAlone}
            projectKey={projectKey}
          />
        </NumberedListItem>

        <NumberedListItem>
          <SentenceWithHighlights
            highlightKeys={['task']}
            translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build.ccpp"
          />
          <Text as="ul" className="sw:list-none sw:max-w-full sw:mt-2">
            <li>
              <SentenceWithHighlights
                highlightKeys={['build_wrapper']}
                translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.build_script.ccpp"
              />
              <CodeSnippet
                className="sw:p-6"
                isOneLine
                snippet={codeSnippetDownload[os].scriptBuild}
              />
              <CompilationInfo />
            </li>
          </Text>
        </NumberedListItem>

        <NumberedListItem>
          <SentenceWithHighlights
            highlightKeys={['task', 'after']}
            highlightPrefixKeys="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.run"
            translationKey="onboarding.tutorial.with.azure_pipelines.BranchAnalysis.run.ccpp"
          />
        </NumberedListItem>

        <PublishSteps />
      </NumberedList>
    </>
  );
}
