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

import { Table } from '@sonarsource/echoes-react';
import { PointerEventsCheckLevel } from '@testing-library/user-event';
import { renderWithContext } from '~shared/helpers/test-utils';
import { byRole } from '~shared/helpers/testSelector';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { CiSelectionContext } from '../ciConfigurationEligibility';
import { CiProjectSelectionCell } from '../CiProjectSelectionCell';
import { CiProjectsSelectionHeader } from '../CiProjectsSelectionHeader';

const PREFIX = 'onboarding_dashboard.ci_configuration.selection';

const CONTEXT: CiSelectionContext = { offeredProviders: [CiConfigurationProvider.Gitlab] };

function mockProject(key: string, overrides: Partial<OnboardingProject> = {}): OnboardingProject {
  return {
    alm: OnboardingDevopsPlatform.Gitlab,
    analysisMode: OnboardingProjectAnalysisMode.None,
    key,
    name: key,
    scanStatus: OnboardingProjectScanStatus.NotScanned,
    ...overrides,
  };
}

const ELIGIBLE = mockProject('eligible');
const ANALYZED = mockProject('analyzed', { scanStatus: OnboardingProjectScanStatus.Scanned });
const ON_BITBUCKET = mockProject('on-bitbucket', { alm: OnboardingDevopsPlatform.Bitbucket });

const ui = {
  checkbox: (name: string) => byRole('checkbox', { name: `${PREFIX}.select_project.${name}` }),
  selectPage: byRole('checkbox', { name: `${PREFIX}.select_page` }),
};

function renderRows(
  projects: OnboardingProject[],
  selectedKeys: string[],
  onCheck = jest.fn(),
  onCheckPage = jest.fn(),
) {
  return renderWithContext(
    <Table ariaLabel="selection rows" gridTemplate="min-content auto">
      <Table.Header>
        <Table.Row>
          <CiProjectsSelectionHeader
            context={CONTEXT}
            isSelected={(project) => selectedKeys.includes(project.key)}
            onCheck={onCheckPage}
            projects={projects}
          />
          <Table.ColumnHeaderCell label="name" />
        </Table.Row>
      </Table.Header>

      <Table.Body>
        {projects.map((project) => (
          <Table.Row key={project.key}>
            <CiProjectSelectionCell
              context={CONTEXT}
              isSelected={selectedKeys.includes(project.key)}
              onCheck={(isSelected) => {
                onCheck(project.key, isSelected);
              }}
              project={project}
            />
            <Table.Cell>{project.name}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>,
    { userEventOptions: { pointerEventsCheck: PointerEventsCheckLevel.Never } },
  );
}

describe('a project that cannot be configured', () => {
  it.each([
    ['already analyzed', ANALYZED],
    ['on a platform the server does not run on', ON_BITBUCKET],
  ])('has a disabled checkbox that says why when it is %s and not selected', (_, project) => {
    renderRows([project], []);

    const checkbox = ui.checkbox(project.name).get();
    expect(checkbox).toHaveAttribute('aria-disabled', 'true');
    expect(checkbox).toHaveAttribute('title');
  });

  it.each([
    ['already analyzed', ANALYZED],
    ['on a platform the server does not run on', ON_BITBUCKET],
  ])(
    'keeps an enabled checkbox that unchecks it when it is %s but was selected',
    async (_, project) => {
      const onCheck = jest.fn();
      const { user } = renderRows([project], [project.key], onCheck);

      const checkbox = ui.checkbox(project.name).get();
      expect(checkbox).toBeChecked();
      expect(checkbox).not.toHaveAttribute('aria-disabled', 'true');
      expect(checkbox).toHaveAttribute('title');

      await user.click(checkbox);

      expect(onCheck).toHaveBeenCalledWith(project.key, false);
    },
  );

  it('can be checked when eligible, and not once blocked', async () => {
    const onCheck = jest.fn();
    const { user } = renderRows([ELIGIBLE, ANALYZED], [], onCheck);

    await user.click(ui.checkbox('eligible').get());
    await user.click(ui.checkbox('analyzed').get());

    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(onCheck).toHaveBeenCalledWith('eligible', true);
  });
});

describe('select all', () => {
  it('still acts on the eligible projects only, not on a selected one that became blocked', async () => {
    const onCheckPage = jest.fn();
    const { user } = renderRows([ELIGIBLE, ANALYZED], ['analyzed'], jest.fn(), onCheckPage);

    await user.click(ui.selectPage.get());

    expect(onCheckPage).toHaveBeenCalledWith([ELIGIBLE], true);
  });
});
