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

import { Component } from '../../../../types/types';
import CreateYmlFile from '../../components/CreateYmlFile';
import { GITHUB_ACTIONS_RUNS_ON_WINDOWS } from '../constants';
import { generateGitHubActionsYaml } from '../utils';
import MonorepoDocLinkFallback from './MonorepoDocLinkFallback';

/**
 * Directory the `dotnet-sonarscanner` tool is installed into. It sits inside the scanner cache
 * directory, so that the single `actions/cache` step covers both the scanner downloads and the tool
 * itself.
 *
 * `~` is expanded by PowerShell cmdlets but not by the `dotnet` native executable, which would take
 * it literally and create a `~` folder in the workspace, hence `$env:USERPROFILE`.
 */
const SCANNER_TOOL_PATH = String.raw`$env:USERPROFILE\.sonar\cache\scanner`;
const SCANNER_EXECUTABLE = String.raw`${SCANNER_TOOL_PATH}\dotnet-sonarscanner`;

export interface DotNetProps {
  branchesEnabled?: boolean;
  component: Component;
  mainBranchName: string;
  monorepo?: boolean;
}

function dotnetYamlSteps(projectKey: string) {
  return `
      - name: Set up JDK 21
        uses: actions/setup-java@c1e323688fd81a25caa38c78aa6df2d33d3e20d9 # v4.8.0
        with:
          java-version: 21
          distribution: 'zulu' # Alternative distribution options are available.
      - name: Cache SonarQube packages and scanner
        id: cache-sonar
        uses: actions/cache@0057852bfaa89a56745cba8c7296529d2fc39830 # v4.3.0
        with:
          path: ~\\.sonar\\cache
          key: \${{ runner.os }}-sonar
          restore-keys: \${{ runner.os }}-sonar
      - name: Install SonarQube scanner
        if: steps.cache-sonar.outputs.cache-hit != 'true'
        shell: powershell
        run: dotnet tool update dotnet-sonarscanner --tool-path "${SCANNER_TOOL_PATH}"
      - name: Build and analyze
        shell: powershell
        run: |
          & "${SCANNER_EXECUTABLE}" begin /k:"${projectKey}" /d:sonar.token="\${{ secrets.SONAR_TOKEN }}" /d:sonar.host.url="\${{ secrets.SONAR_HOST_URL }}"
          dotnet build
          & "${SCANNER_EXECUTABLE}" end /d:sonar.token="\${{ secrets.SONAR_TOKEN }}"`;
}

export default function DotNet(props: DotNetProps) {
  const { component, branchesEnabled, mainBranchName, monorepo } = props;

  if (monorepo) {
    return <MonorepoDocLinkFallback />;
  }

  return (
    <CreateYmlFile
      yamlFileName=".github/workflows/build.yml"
      yamlTemplate={generateGitHubActionsYaml(
        mainBranchName,
        !!branchesEnabled,
        GITHUB_ACTIONS_RUNS_ON_WINDOWS,
        dotnetYamlSteps(component.key),
      )}
    />
  );
}
