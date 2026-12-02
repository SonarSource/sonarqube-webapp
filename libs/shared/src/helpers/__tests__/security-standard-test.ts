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

import { StandardsInformation } from '../../types/security';
import {
  ExtendedStandardsInformation,
  renderCASACategory,
  renderCRACategory,
  renderCWECategory,
  renderOwaspAsvs40Category,
  renderOwaspMasvsV2Category,
  renderOwaspMobileTop102024Category,
  renderOwaspTop102021Category,
  renderOwaspTop102025Category,
  renderOwaspTop10Category,
  renderOwaspTop10ForLlm2025Category,
  renderPciDss32Category,
  renderPciDss40Category,
  renderSonarSourceSecurityCategory,
  renderStigCategory,
  renderStigV6Category,
} from '../security-standards';

describe('standards renderers', () => {
  const standards: StandardsInformation = {
    casa: {
      '1': {
        title: 'Main category',
      },
      '2': {
        title: 'Sub category',
      },
    },
    cwe: {
      '1004': {
        title: "Sensitive Cookie Without 'HttpOnly' Flag",
      },
      unknown: {
        title: 'No CWE associated',
      },
    },
    'cwe-2025': {},
    'cwe-2024': {
      787: { title: 'Out-of-bounds Write' },
      79: { title: 'Cross-site Scripting (XSS)' },
      89: { title: 'SQL Injection' },
      416: { title: 'Use After Free' },
    },
    'cwe-2023': {
      787: { title: 'Out-of-bounds Write' },
      79: { title: 'Cross-site Scripting (XSS)' },
      89: { title: 'SQL Injection' },
      352: { title: 'Cross-Site Request Forgery (CSRF)' },
    },
    'cwe-2022': {
      787: { title: 'Out-of-bounds Write' },
      79: { title: 'Cross-site Scripting (XSS)' },
      89: { title: 'SQL Injection' },
    },
    'cwe-2021': {
      787: { title: 'Out-of-bounds Write' },
      79: { title: 'Cross-site Scripting (XSS)' },
      125: { title: 'Out-of-bounds Read' },
    },
    'owaspMobileTop10-2024': {
      m1: {
        title: 'Improper Credential Usage',
      },
    },
    owaspTop10: {
      a1: {
        title: 'Injection',
      },
    },
    'owaspTop10-2021': {
      a1: {
        title: 'Injection',
      },
    },
    'owaspTop10-2025': {
      a1: {
        title: 'Broken Access Control',
      },
      a8: {
        title: 'Software or Data Integrity Failures',
      },
    },
    'owaspLlmTop10-2026': { llm3: { title: 'Excessive Agency' } },
    'owaspLlmTop10-2025': {
      llm1: {
        title: 'Prompt Injection',
      },
      llm2: {
        title: 'Sensitive Information Disclosure',
      },
      llm10: {
        title: 'Unbounded Consumption',
      },
    },
    sonarsourceSecurity: {
      xss: {
        title: 'Cross-Site Scripting (XSS)',
      },
      others: {
        title: 'Others',
      },
    },
    'pciDss-3.2': {
      '1': {
        title: 'Install and maintain a firewall configuration to protect cardholder data',
      },
    },
    'pciDss-4.0': {
      '1': {
        title: 'Install and maintain a firewall configuration to protect cardholder data',
      },
    },
    'owaspAsvs-4.0': {
      '1': {
        title: 'Main category',
      },
      '1.1': {
        title: 'Sub category',
        level: '2',
      },
    },
    'owaspAsvs-5.0': {
      '1': {
        title: 'Main category V5',
      },
      '1.1': {
        title: 'Sub category V5',
        level: '3',
      },
    },
    'owaspMasvs-v2': {
      'MASVS-STORAGE': {
        title: 'Storage',
      },
      'MASVS-STORAGE-1': {
        title: 'The app securely stores sensitive data.',
      },
    },
    'stig-ASD_V5R3': {
      'v-123': {
        title: 'Stig requirement',
      },
    },
    'stig-ASD_V6': {
      'v-456': {
        title: 'Stig requirement V6',
      },
    },
    misra: {},
    'wcag-2.0': {},
    'wcag-2.1': {},
    'wcag-2.2': {},
    cra: {
      '1': {
        title: 'Part I - Cybersecurity requirements',
        level: '1',
      },
      '1.2.a': {
        title: 'be made available on the market without known exploitable vulnerabilities',
        level: '3',
      },
    },
  };

  const extendedStandards = standards as ExtendedStandardsInformation;
  // Add the OWASP Mobile Top 10 2024 data for testing (this will be part of the standards object above once SQS issues are updated with new standards)
  extendedStandards['owaspMobileTop10-2024'] = {
    m1: {
      title: 'Improper Credential Usage',
    },
    m2: {
      title: 'Inadequate Supply Chain Security',
    },
  };

  it('should render cwe categories correctly', () => {
    expect(renderCWECategory(standards, '1004')).toEqual(
      "CWE-1004 - Sensitive Cookie Without 'HttpOnly' Flag",
    );
    expect(renderCWECategory(standards, '124')).toEqual('CWE-124');
    expect(renderCWECategory(standards, 'unknown')).toEqual('No CWE associated');
    // Test that the "CWE-" prefix is handled correctly (backend sends values with prefix)
    expect(renderCWECategory(standards, 'CWE-1004')).toEqual(
      "CWE-1004 - Sensitive Cookie Without 'HttpOnly' Flag",
    );
    expect(renderCWECategory(standards, 'CWE-124')).toEqual('CWE-124');
    expect(renderCWECategory(standards, 'cwe-1004')).toEqual(
      "CWE-1004 - Sensitive Cookie Without 'HttpOnly' Flag",
    );
  });

  it('should render owasp categories correctly', () => {
    expect(renderOwaspTop10Category(standards, 'a1')).toEqual('A1 - Injection');
    expect(renderOwaspTop10Category(standards, 'a1', true)).toEqual('OWASP A1 - Injection');
    expect(renderOwaspTop10Category(standards, 'a2')).toEqual('A2');
    expect(renderOwaspTop10Category(standards, 'a2', true)).toEqual('OWASP A2');
  });

  it('should render OwaspAsvs 4.0 correctly', () => {
    expect(renderOwaspAsvs40Category(standards, '1')).toEqual('1 - Main category');
    expect(renderOwaspAsvs40Category(standards, '1.1')).toEqual('1.1 - Sub category (Level 2)');
  });

  it('should render Pci Dss 3.2 correctly', () => {
    expect(renderPciDss32Category(standards, '1')).toEqual(
      '1 - Install and maintain a firewall configuration to protect cardholder data',
    );
    expect(renderPciDss32Category(standards, '1.1')).toEqual('1.1');
  });

  it('should render Pci Dss 4.0 correctly', () => {
    expect(renderPciDss40Category(standards, '1')).toEqual(
      '1 - Install and maintain a firewall configuration to protect cardholder data',
    );
    expect(renderPciDss40Category(standards, '1.1')).toEqual('1.1');
  });

  it('should render sonarsource categories correctly', () => {
    expect(renderSonarSourceSecurityCategory(standards, 'xss')).toEqual(
      'Cross-Site Scripting (XSS)',
    );
    expect(renderSonarSourceSecurityCategory(standards, 'xss', true)).toEqual(
      'SONAR Cross-Site Scripting (XSS)',
    );
    expect(renderSonarSourceSecurityCategory(standards, 'others')).toEqual('Others');
    expect(renderSonarSourceSecurityCategory(standards, 'others', true)).toEqual('Others');
  });

  it('should render casa categories correctly', () => {
    expect(renderCASACategory(standards, '1')).toEqual('1 - Main category');
    expect(renderCASACategory(standards, '2')).toEqual('2 - Sub category');
  });

  it('should render stig requirements correctly', () => {
    expect(renderStigCategory(standards, 'v-123')).toEqual('v-123 - Stig requirement');
    expect(renderStigCategory(standards, 'none')).toEqual('none');
  });

  it('should render OWASP Mobile Top 10 2024 categories correctly', () => {
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm1')).toEqual(
      'M1 - Improper Credential Usage',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm1', true)).toEqual(
      'OWASP Mobile M1 - Improper Credential Usage',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm2')).toEqual(
      'M2 - Inadequate Supply Chain Security',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm2', true)).toEqual(
      'OWASP Mobile M2 - Inadequate Supply Chain Security',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm3')).toEqual('M3');
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'm3', true)).toEqual(
      'OWASP Mobile M3',
    );
    // Test that leading zeros are handled correctly (backend sends M01, M02, M08, M10)
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'M01')).toEqual(
      'M1 - Improper Credential Usage',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'M02')).toEqual(
      'M2 - Inadequate Supply Chain Security',
    );
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'M08')).toEqual('M8');
    expect(renderOwaspMobileTop102024Category(extendedStandards, 'M10')).toEqual('M10');
  });

  it('should render OWASP Top 10 2021 categories correctly', () => {
    expect(renderOwaspTop102021Category(standards, 'a1')).toEqual('A1 - Injection');
    expect(renderOwaspTop102021Category(standards, 'a1', true)).toEqual('OWASP A1 - Injection');
    expect(renderOwaspTop102021Category(standards, 'a2')).toEqual('A2');
    expect(renderOwaspTop102021Category(standards, 'a2', true)).toEqual('OWASP A2');
    // Test that leading zeros are handled correctly
    expect(renderOwaspTop102021Category(standards, 'A01')).toEqual('A1 - Injection');
    expect(renderOwaspTop102021Category(standards, 'A08')).toEqual('A8');
  });

  it('should render OWASP Top 10 2025 categories correctly', () => {
    expect(renderOwaspTop102025Category(standards, 'a1')).toEqual('A1 - Broken Access Control');
    expect(renderOwaspTop102025Category(standards, 'a1', true)).toEqual(
      'OWASP A1 - Broken Access Control',
    );
    expect(renderOwaspTop102025Category(standards, 'a8')).toEqual(
      'A8 - Software or Data Integrity Failures',
    );
    expect(renderOwaspTop102025Category(standards, 'a2')).toEqual('A2');
    expect(renderOwaspTop102025Category(standards, 'a2', true)).toEqual('OWASP A2');
    // Test that leading zeros are handled correctly
    expect(renderOwaspTop102025Category(standards, 'A01')).toEqual('A1 - Broken Access Control');
    expect(renderOwaspTop102025Category(standards, 'A08')).toEqual(
      'A8 - Software or Data Integrity Failures',
    );
    expect(renderOwaspTop102025Category(standards, 'A10')).toEqual('A10');
  });

  it('should render STIG V5R3 categories correctly', () => {
    expect(renderStigCategory(standards, 'v-123')).toEqual('v-123 - Stig requirement');
    expect(renderStigCategory(standards, 'none')).toEqual('none');
  });

  it('should render STIG V6 categories correctly', () => {
    expect(renderStigV6Category(standards, 'v-456')).toEqual('v-456 - Stig requirement V6');
    expect(renderStigV6Category(standards, 'v-999')).toEqual('v-999');
    // Test with empty standards object
    expect(renderStigV6Category({} as StandardsInformation, 'v-456')).toEqual('v-456');
  });

  it('should render OWASP MASVS v2 categories correctly', () => {
    expect(renderOwaspMasvsV2Category(standards, 'MASVS-STORAGE')).toEqual(
      'MASVS-STORAGE - Storage',
    );
    expect(renderOwaspMasvsV2Category(standards, 'MASVS-STORAGE-1')).toEqual(
      'MASVS-STORAGE-1 - The app securely stores sensitive data.',
    );
    expect(renderOwaspMasvsV2Category(standards, 'unknown')).toEqual('unknown');
  });

  it('should render OWASP Top 10 For LLM 2025 categories correctly', () => {
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM01')).toEqual(
      'LLM1 - Prompt Injection',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM01', true)).toEqual(
      'OWASP LLM1 - Prompt Injection',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM02')).toEqual(
      'LLM2 - Sensitive Information Disclosure',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM02', true)).toEqual(
      'OWASP LLM2 - Sensitive Information Disclosure',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM10')).toEqual(
      'LLM10 - Unbounded Consumption',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM10', true)).toEqual(
      'OWASP LLM10 - Unbounded Consumption',
    );
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM03')).toEqual('LLM3');
    expect(renderOwaspTop10ForLlm2025Category(standards, 'LLM03', true)).toEqual('OWASP LLM3');
    expect(renderOwaspTop10ForLlm2025Category(standards, 'llm01')).toEqual(
      'LLM1 - Prompt Injection',
    );
  });

  describe('renderCRACategory', () => {
    it('should render CRA categories', () => {
      expect(renderCRACategory(standards, '1')).toBe('1 - Part I - Cybersecurity requirements');
      expect(renderCRACategory(standards, '1.2.a')).toBe(
        '1.2.a - be made available on the market without known exploitable vulnerabilities',
      );
    });

    it('should return the raw key when category is not found', () => {
      expect(renderCRACategory(standards, 'unknown')).toBe('unknown');
    });
  });
});
