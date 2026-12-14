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

import { renderHook } from '@testing-library/react';
import {
  initializeFeatureFlagTestUtils,
  mockFlags,
  removeFlags,
  resetFeatureFlagMocks,
} from '~adapters/helpers/feature-flags-test-utils';
import { DEFAULT_PERFORMANCE_LIMITS } from '~shared/helpers/architecture';
import { useFlag, useFlags } from '../feature-flags';

jest.mock('~shared/helpers/feature-flags', () => {
  const actual = jest.requireActual<typeof import('~shared/helpers/feature-flags')>(
    '~shared/helpers/feature-flags',
  );

  return {
    ...actual,
    sharedFeatureFlagDefaults: { ...actual.sharedFeatureFlagDefaults, futureSharedFlag: true },
  };
});

const useDefaultFlags = useFlags;

beforeEach(() => {
  initializeFeatureFlagTestUtils();
});

afterEach(() => {
  resetFeatureFlagMocks();
});

describe('useFlags', () => {
  it('does not expose newly registered shared flags through the legacy hook', () => {
    const { result } = renderHook(() => useFlags());

    expect(result.current).not.toHaveProperty('futureSharedFlag');
  });

  it('should expose the default SQS flag values', () => {
    const { result } = renderHook(() => useFlags());

    expect(result.current).toMatchObject({ designArchitectureSquadExtensionPack: true });
    expect(result.current).not.toHaveProperty('scaEnableGroupNotificationSubscriptions');
    expect(result.current).not.toHaveProperty('scaShowRiskCopyAiPromptButton');
  });
});

describe('useFlag', () => {
  it('uses static SQS values for shared flag names', () => {
    const { result } = renderHook(() => ({
      extensionPack: useFlag('designArchitectureSquadExtensionPack'),
      groupNotifications: useFlag('scaEnableGroupNotificationSubscriptions'),
      performanceLimits: useFlag('designArchitectureSquadPerformanceLimits'),
      prohibitedLicenseFixGuidance: useFlag(
        'scaEnableProhibitedLicenseExistingApprovalFixGuidance',
      ),
      riskCopyAiPromptButton: useFlag('scaShowRiskCopyAiPromptButton'),
    }));

    expect(result.current.extensionPack).toBe(true);
    expect(result.current.groupNotifications).toBe(true);
    expect(result.current.prohibitedLicenseFixGuidance).toBe(true);
    expect(result.current.riskCopyAiPromptButton).toBe(false);
    expect(result.current.performanceLimits).toBe(DEFAULT_PERFORMANCE_LIMITS);
  });
});

describe('Sonar 27 branding', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['https://next.sonarqube.com/sonarqube/projects', true],
    ['http://next.sonarqube.com', true],
    ['http://next.sonarqube.com/sonarqube', true],
    ['http://next.sonarqube.com:9000/sonarqube', true],
    ['https://next.sonarqube.com:8443/sonarqube', true],
    ['ftp://next.sonarqube.com/sonarqube', true],
    ['https://next.sonarqube.com.example.org/sonarqube', false],
    ['https://sonarqube.example.org/sonarqube', false],
  ])('at %s, returns %s', (url, enabled) => {
    jest.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      hostname: new URL(url).hostname,
    });

    const { result } = renderHook(() => useFlag('frontEndEngineeringReleaseSonarBrand27'));

    expect(result.current).toBe(enabled);
  });
});

describe('feature-flag test helpers', () => {
  it.each([true, false, 0, 42, '', 'enabled', { enabled: true }, ['enabled']])(
    'supports the flag value %p',
    (value) => {
      mockFlags({ customFlag: value });

      const { result } = renderHook(() => useFlags());

      expect(result.current.customFlag).toEqual(value);
      expect(result.current.designArchitectureSquadExtensionPack).toBe(true);
    },
  );

  it.each(['example-multi-word-flag', 'exampleMultiWordFlag', 'example_multi_word_flag'])(
    'normalizes the flag key %s',
    (key) => {
      mockFlags({ [key]: true });

      const { result } = renderHook(() => useFlags());

      expect(result.current.exampleMultiWordFlag).toBe(true);
      expect(result.current['example-multi-word-flag']).toBe(true);
      expect(result.current.example_multi_word_flag).toBe(true);
    },
  );

  it('uses overrides without changing the production defaults', () => {
    mockFlags({ designArchitectureSquadExtensionPack: false });

    const { result } = renderHook(() => useFlags());

    expect(result.current.designArchitectureSquadExtensionPack).toBe(false);
    expect(useDefaultFlags().designArchitectureSquadExtensionPack).toBe(true);
  });

  it('replaces earlier overrides when mocking another flag set', () => {
    mockFlags({ initialFlag: true });

    const { result, rerender } = renderHook(() => useFlags());

    mockFlags({ replacementFlag: 'enabled' });
    rerender();

    expect(result.current).not.toHaveProperty('initialFlag');
    expect(result.current.replacementFlag).toBe('enabled');
  });

  it('removes all aliases of a flag and restores its default', () => {
    mockFlags({ designArchitectureSquadExtensionPack: false, customFlag: 'enabled' });

    const { result, rerender } = renderHook(() => useFlags());

    removeFlags('design_architecture_squad_extension_pack');
    rerender();

    expect(result.current.designArchitectureSquadExtensionPack).toBe(true);
    expect(result.current).not.toHaveProperty('design-architecture-squad-extension-pack');
    expect(result.current).not.toHaveProperty('design_architecture_squad_extension_pack');
    expect(result.current.customFlag).toBe('enabled');
  });

  it('removes flags that have no production default', () => {
    mockFlags({ customFlag: 'enabled' });

    const { result, rerender } = renderHook(() => useFlags());

    removeFlags('custom-flag');
    rerender();

    expect(result.current).not.toHaveProperty('customFlag');
  });

  it.each([initializeFeatureFlagTestUtils, resetFeatureFlagMocks])(
    'restores the real adapter when calling %p',
    (reset) => {
      mockFlags({ designArchitectureSquadExtensionPack: false, customFlag: 'enabled' });

      const { result, rerender } = renderHook(() => useFlags());

      reset();
      rerender();

      expect(useFlags).toBe(useDefaultFlags);
      expect(result.current.designArchitectureSquadExtensionPack).toBe(true);
      expect(result.current).not.toHaveProperty('customFlag');
    },
  );

  it.each([null, undefined, () => true, Symbol('flag'), 1n])(
    'rejects the unsupported flag value %p',
    (value) => {
      expect(() => {
        mockFlags({ customFlag: value } as Parameters<typeof mockFlags>[0]);
      }).toThrow(TypeError);
    },
  );
});
