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

import { act, renderHook } from '@testing-library/react';
import { CiConfigurationProvider } from '~shared/types/ci-configuration';
import {
  OnboardingDevopsPlatform,
  OnboardingProject,
  OnboardingProjectAnalysisMode,
  OnboardingProjectScanStatus,
} from '~shared/types/onboarding';
import { useCiProjectSelection } from '../useCiProjectSelection';

const GITLAB_ONLY = [CiConfigurationProvider.Gitlab];
const BOTH = [CiConfigurationProvider.Gitlab, CiConfigurationProvider.Github];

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

const ELIGIBLE_A = mockProject('eligible-a');
const ELIGIBLE_B = mockProject('eligible-b');
const GITHUB = mockProject('on-github', { alm: OnboardingDevopsPlatform.Github });
const ANALYZED = mockProject('analyzed', { scanStatus: OnboardingProjectScanStatus.Scanned });

it('starts empty', () => {
  const { result } = renderHook(() => useCiProjectSelection(GITLAB_ONLY));

  expect(result.current.selectedKeys).toEqual([]);
  expect(result.current.isSelected(ELIGIBLE_A)).toBe(false);
});

it('selects and deselects projects', () => {
  const { result } = renderHook(() => useCiProjectSelection(GITLAB_ONLY));

  act(() => {
    result.current.setSelected([ELIGIBLE_A, ELIGIBLE_B], true);
  });
  expect(result.current.selectedKeys).toEqual(['eligible-a', 'eligible-b']);
  expect(result.current.isSelected(ELIGIBLE_A)).toBe(true);

  act(() => {
    result.current.setSelected([ELIGIBLE_A], false);
  });
  expect(result.current.selectedKeys).toEqual(['eligible-b']);
  expect(result.current.isSelected(ELIGIBLE_A)).toBe(false);
});

it('never selects a project that cannot be configured', () => {
  const { result } = renderHook(() => useCiProjectSelection(GITLAB_ONLY));

  act(() => {
    result.current.setSelected([ELIGIBLE_A, GITHUB, ANALYZED], true);
  });

  expect(result.current.selectedKeys).toEqual(['eligible-a']);
});

it('selects the projects of GitHub once the server runs on it', () => {
  const { result } = renderHook(() => useCiProjectSelection(BOTH));

  act(() => {
    result.current.setSelected([GITHUB], true);
  });

  expect(result.current.selectedKeys).toEqual(['on-github']);
  expect(result.current.selectedProvider).toBe(CiConfigurationProvider.Github);
});

it('keeps to the platform of the first project selected', () => {
  const { result } = renderHook(() => useCiProjectSelection(BOTH));

  act(() => {
    result.current.setSelected([GITHUB, ELIGIBLE_A, ANALYZED], true);
  });
  expect(result.current.selectedKeys).toEqual(['on-github']);

  act(() => {
    result.current.setSelected([ELIGIBLE_A], true);
  });
  expect(result.current.selectedKeys).toEqual(['on-github']);
  expect(result.current.context.selectedProvider).toBe(CiConfigurationProvider.Github);
});

it('frees the choice of the platform once the selection is empty', () => {
  const { result } = renderHook(() => useCiProjectSelection(BOTH));

  act(() => {
    result.current.setSelected([ELIGIBLE_A], true);
  });
  expect(result.current.selectedProvider).toBe(CiConfigurationProvider.Gitlab);

  act(() => {
    result.current.setSelected([ELIGIBLE_A], false);
  });
  expect(result.current.selectedProvider).toBeUndefined();

  act(() => {
    result.current.setSelected([GITHUB], true);
  });
  expect(result.current.selectedKeys).toEqual(['on-github']);
});

it('keeps the selection of a page while another page is selected', () => {
  const { result } = renderHook(() => useCiProjectSelection(GITLAB_ONLY));

  act(() => {
    result.current.setSelected([ELIGIBLE_A], true);
  });
  act(() => {
    result.current.setSelected([ELIGIBLE_B], true);
  });

  expect(result.current.selectedKeys).toEqual(['eligible-a', 'eligible-b']);
});

it('clears the selection', () => {
  const { result } = renderHook(() => useCiProjectSelection(GITLAB_ONLY));

  act(() => {
    result.current.setSelected([ELIGIBLE_A, ELIGIBLE_B], true);
  });
  act(() => {
    result.current.clear();
  });

  expect(result.current.selectedKeys).toEqual([]);
});
