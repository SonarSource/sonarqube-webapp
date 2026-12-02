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

import { StandardsInformationKey } from '../../types/security';
import { ComplianceReportFilter } from '../compliance-report-filter';
import {
  buildComplianceStandards,
  buildComplianceStandardsForCategory,
  generatePdfExportStandards,
  getAllComplianceStandardFacets,
  getAllSecurityStandards,
  getAllStandardLevels,
  getDefaultPdfStandards,
  getStandardDefinition,
  getStandardDefinitionByQueryProp,
  getStandardLevels,
  getStandardNavigationCategories,
  getStandardsAvailableInIssuesFilter,
  getStandardsAvailableInPDFReports,
  getStandardsInformationKeyFromRegistry,
  getStandardUrl,
  getStandardVersionsFromRegistry,
  isComplianceStandardFacet,
  isStandardAvailableInPDFReports,
  mapBackendFacetKeyToQueryProp,
  mapFacetToBackendName,
  mapOpenFacetsToBackendFacets,
  parseComplianceStandards,
  parseStandardsFromQuery,
  populateStandardsFromParsed,
  SecurityStandard,
  shouldOpenSonarSourceSecurityFacet,
  shouldOpenStandardsChildFacet,
  shouldOpenStandardsFacet,
} from '../compliance-standards-registry';
import { STANDARDS_REGISTRY } from '../compliance-standards-registry-definitions';

describe('compliance-standards-registry', () => {
  it('keeps LLM 2025 and 2026 issue filters and facet counts separate', async () => {
    const oldKey = StandardsInformationKey.OWASP_TOP10_FOR_LLM_2025;
    const newKey = StandardsInformationKey.OWASP_TOP10_FOR_LLM_2026;
    const serialized = buildComplianceStandards({
      [oldKey]: ['LLM06'],
      [newKey]: ['LLM03'],
    });
    expect(serialized).toBe(
      'owasp_llm-top10:urn:sonar-security-standard:owasp:llm-top10:2026=LLM03&owasp_llm-top10:urn:sonar-security-standard:owasp:llm-top10:2025=LLM06',
    );
    expect(parseComplianceStandards(serialized)).toEqual({
      [oldKey]: ['LLM06'],
      [newKey]: ['LLM03'],
    });
    expect(
      mapBackendFacetKeyToQueryProp(
        'owasp_llm-top10:urn:sonar-security-standard:owasp:llm-top10:2026',
      ),
    ).toBe(newKey);
    expect(getStandardsAvailableInIssuesFilter().map((s) => s.key)).toEqual(
      expect.arrayContaining([oldKey, newKey]),
    );
    const { getStandards } = await import('../security-standards');
    const standards = await getStandards();
    expect(getStandardDefinition(newKey)?.renderCategory(standards, 'LLM03')).toBe(
      'LLM3 - Excessive Agency',
    );
    expect(getStandardDefinition(oldKey)?.renderCategory(standards, 'LLM03')).toBe(
      'LLM3 - Supply Chain',
    );
    expect(getStandardsInformationKeyFromRegistry(SecurityStandard.OWASP_LLM_TOP10)).toBe(newKey);
  });

  describe('STANDARDS_REGISTRY', () => {
    it('should contain all expected standards', () => {
      expect(STANDARDS_REGISTRY.length).toBeGreaterThan(0);
      expect(STANDARDS_REGISTRY).toContainEqual(
        expect.objectContaining({
          key: StandardsInformationKey.SONARSOURCE,
          displayName: 'sonarsourceSecurity',
        }),
      );
    });

    it('should contain the CRA standard', () => {
      expect(STANDARDS_REGISTRY).toContainEqual(
        expect.objectContaining({
          key: StandardsInformationKey.CRA,
          displayName: 'cra',
          availableInPDFReports: true,
        }),
      );
    });

    it('should have unique keys for each standard', () => {
      const keys = STANDARDS_REGISTRY.map((s) => s.key);
      const uniqueKeys = new Set(keys);
      expect(uniqueKeys.size).toBe(keys.length);
    });

    it('should have all required properties for each standard', () => {
      STANDARDS_REGISTRY.forEach((standard) => {
        expect(standard).toHaveProperty('backendKey');
        expect(standard).toHaveProperty('displayName');
        expect(standard).toHaveProperty('enumKey');
        expect(standard).toHaveProperty('key');
        expect(standard).toHaveProperty('queryProp');
        expect(standard).toHaveProperty('renderCategory');
        expect(typeof standard.renderCategory).toBe('function');
      });
    });
  });

  describe('getStandardDefinition', () => {
    it('should return the correct standard definition by key', () => {
      const definition = getStandardDefinition(StandardsInformationKey.SONARSOURCE);
      expect(definition).toBeDefined();
      expect(definition?.key).toBe(StandardsInformationKey.SONARSOURCE);
      expect(definition?.displayName).toBe('sonarsourceSecurity');
    });

    it('should return the correct definition for PCI DSS 4.0', () => {
      const definition = getStandardDefinition(StandardsInformationKey.PCI_DSS_4_0);
      expect(definition).toBeDefined();
      expect(definition?.key).toBe(StandardsInformationKey.PCI_DSS_4_0);
      expect(definition?.version).toBe('4.0');
    });

    it('should return the correct definition for OWASP Top 10 2025', () => {
      const definition = getStandardDefinition(StandardsInformationKey.OWASP_TOP10_2025);
      expect(definition).toBeDefined();
      expect(definition?.key).toBe(StandardsInformationKey.OWASP_TOP10_2025);
      expect(definition?.version).toBe('2025');
    });

    it('should return undefined for non-existent key', () => {
      const definition = getStandardDefinition('non-existent-key' as StandardsInformationKey);
      expect(definition).toBeUndefined();
    });

    it('should return the correct definition for CRA', () => {
      const definition = getStandardDefinition(StandardsInformationKey.CRA);
      expect(definition).toBeDefined();
      expect(definition?.key).toBe(StandardsInformationKey.CRA);
      expect(definition?.displayName).toBe('cra');
      expect(definition?.queryProp).toBe('cra');
      expect(definition?.availableInPDFReports).toBe(true);
      expect(definition?.pdfLabel).toBe('CRA');
    });
  });

  describe('getStandardDefinitionByQueryProp', () => {
    it('should return the correct standard definition by queryProp', () => {
      const definition = getStandardDefinitionByQueryProp('sonarsourceSecurity');
      expect(definition).toBeDefined();
      expect(definition?.queryProp).toBe('sonarsourceSecurity');
      expect(definition?.key).toBe(StandardsInformationKey.SONARSOURCE);
    });

    it('should return the correct definition for versioned standards', () => {
      const definition = getStandardDefinitionByQueryProp('pciDss-4.0');
      expect(definition).toBeDefined();
      expect(definition?.queryProp).toBe('pciDss-4.0');
      expect(definition?.version).toBe('4.0');
    });

    it('should return undefined for non-existent queryProp', () => {
      const definition = getStandardDefinitionByQueryProp('non-existent-query');
      expect(definition).toBeUndefined();
    });
  });

  describe('isStandardAvailableInPDFReports', () => {
    it('should return true for standards available in PDF reports', () => {
      expect(isStandardAvailableInPDFReports(StandardsInformationKey.SONARSOURCE)).toBe(true);
      expect(isStandardAvailableInPDFReports(StandardsInformationKey.PCI_DSS_4_0)).toBe(true);
      expect(isStandardAvailableInPDFReports(StandardsInformationKey.OWASP_TOP10_2025)).toBe(true);
    });

    it('should return false for CWE standard (non-versioned)', () => {
      expect(isStandardAvailableInPDFReports(StandardsInformationKey.CWE)).toBe(false);
    });

    it('should return true for CRA', () => {
      expect(isStandardAvailableInPDFReports(StandardsInformationKey.CRA)).toBe(true);
    });

    it('should return false for non-existent standard', () => {
      expect(isStandardAvailableInPDFReports('non-existent' as StandardsInformationKey)).toBe(
        false,
      );
    });
  });

  describe('getStandardsAvailableInIssuesFilter', () => {
    it('should return standards for issues filter', () => {
      const standards = getStandardsAvailableInIssuesFilter();
      expect(standards.length).toBeGreaterThan(0);
    });

    it('should exclude year-specific CWE Top 25 standards', () => {
      const standards = getStandardsAvailableInIssuesFilter();
      const cweStandards = standards.filter((s) => s.queryProp.startsWith('cwe'));

      // Should only have the base 'cwe' standard, not cwe-2021, cwe-2022, etc.
      expect(cweStandards).toHaveLength(1);
      expect(cweStandards[0].queryProp).toBe('cwe');
      expect(cweStandards[0].version).toBeUndefined();
    });

    it('should include only one standard per queryProp', () => {
      const standards = getStandardsAvailableInIssuesFilter();
      const queryProps = standards.map((s) => s.queryProp);
      const uniqueQueryProps = new Set(queryProps);
      expect(uniqueQueryProps.size).toBe(queryProps.length);
    });

    it('should prefer base standard without version when multiple exist', () => {
      const standards = getStandardsAvailableInIssuesFilter();
      const owaspTop10 = standards.find((s) => s.queryProp === 'owaspTop10');

      // When there are multiple versions, should prefer the base one without version
      // or return the first one if all have versions
      expect(owaspTop10).toBeDefined();
    });
  });

  describe('getStandardsAvailableInPDFReports', () => {
    it('should return only standards available in PDF reports', () => {
      const standards = getStandardsAvailableInPDFReports();
      standards.forEach((standard) => {
        expect(standard.availableInPDFReports).toBe(true);
      });
    });

    it('should include versioned CWE Top 25 standards', () => {
      const standards = getStandardsAvailableInPDFReports();
      const cweStandards = standards.filter((s) => s.enumKey === 'CWE_TOP_25');

      // Should include year-specific CWE standards (2021, 2022, 2023, 2024)
      expect(cweStandards.length).toBeGreaterThan(1);
    });

    it('should not include the base CWE standard', () => {
      const standards = getStandardsAvailableInPDFReports();
      const baseCwe = standards.find((s) => s.key === StandardsInformationKey.CWE);
      expect(baseCwe).toBeUndefined();
    });
  });

  describe('getStandardVersionsFromRegistry', () => {
    it('should return all versions for PCI DSS in reverse order', () => {
      const versions = getStandardVersionsFromRegistry('pciDss');
      expect(versions).toContain('4.0');
      expect(versions).toContain('3.2');
      expect(versions[0]).toBe('4.0'); // Newest first
      expect(versions[1]).toBe('3.2');
    });

    it('should return all versions for OWASP Top 10', () => {
      const versions = getStandardVersionsFromRegistry('owaspTop10');
      expect(versions.length).toBeGreaterThan(0);
      expect(versions).toContain('2025');
      expect(versions).toContain('2021');
      expect(versions).toContain('2017');
    });

    it('should return all versions for OWASP ASVS', () => {
      const versions = getStandardVersionsFromRegistry('owaspAsvs');
      expect(versions).toContain('5.0');
      expect(versions).toContain('4.0');
      expect(versions[0]).toBe('5.0'); // Newest first
    });

    it('should return all versions for CWE Top 25', () => {
      const versions = getStandardVersionsFromRegistry('cweTop25');
      expect(versions.length).toBeGreaterThan(0);
      expect(versions).toEqual(['2025', '2024', '2023', '2022', '2021']);
    });

    it('should return empty array for standard without versions', () => {
      const versions = getStandardVersionsFromRegistry('sonarsourceSecurity');
      expect(versions).toEqual([]);
    });

    it('should return empty array for non-existent standard', () => {
      const versions = getStandardVersionsFromRegistry('non-existent-standard');
      expect(versions).toEqual([]);
    });
  });

  describe('getStandardLevels', () => {
    it('should return levels for OWASP ASVS 5.0', () => {
      const levels = getStandardLevels(StandardsInformationKey.OWASP_ASVS_5_0);
      expect(levels).toEqual(['1', '2', '3']);
    });

    it('should return levels for OWASP ASVS 4.0', () => {
      const levels = getStandardLevels(StandardsInformationKey.OWASP_ASVS_4_0);
      expect(levels).toEqual(['1', '2', '3']);
    });

    it('should return empty array for standards without levels', () => {
      const levels = getStandardLevels(StandardsInformationKey.SONARSOURCE);
      expect(levels).toEqual([]);
    });

    it('should return empty array for non-existent standard', () => {
      const levels = getStandardLevels('non-existent' as StandardsInformationKey);
      expect(levels).toEqual([]);
    });
  });

  describe('getAllSecurityStandards', () => {
    it('should return all unique security standards', () => {
      const standards = getAllSecurityStandards();
      expect(standards.length).toBeGreaterThan(0);
      expect(standards).toContain('sonarsourceSecurity');
      expect(standards).toContain('pciDss');
      expect(standards).toContain('owaspTop10');
      expect(standards).toContain('cweTop25');
      expect(standards).not.toContain('misra');
      expect(standards).not.toContain('wcag');
    });

    it('should not contain duplicates', () => {
      const standards = getAllSecurityStandards();
      const uniqueStandards = new Set(standards);
      expect(uniqueStandards.size).toBe(standards.length);
    });

    it('should include stig', () => {
      const standards = getAllSecurityStandards();
      expect(standards).toContain('stig');
    });

    it('should include casa', () => {
      const standards = getAllSecurityStandards();
      expect(standards).toContain('casa');
    });
  });

  describe('getAllStandardLevels', () => {
    it('should return all unique levels sorted', () => {
      const levels = getAllStandardLevels();
      expect(levels).toEqual(['1', '2', '3']);
    });

    it('should not contain duplicates', () => {
      const levels = getAllStandardLevels();
      const uniqueLevels = new Set(levels);
      expect(uniqueLevels.size).toBe(levels.length);
    });
  });

  describe('getStandardsInformationKeyFromRegistry', () => {
    it('should return the correct key for security standard without version', () => {
      const key = getStandardsInformationKeyFromRegistry('sonarsourceSecurity');
      expect(key).toBe(StandardsInformationKey.SONARSOURCE);
    });

    it('should return the correct key for security standard with version', () => {
      const key = getStandardsInformationKeyFromRegistry('pciDss', '4.0');
      expect(key).toBe(StandardsInformationKey.PCI_DSS_4_0);
    });

    it('should return the correct key for PCI DSS 3.2', () => {
      const key = getStandardsInformationKeyFromRegistry('pciDss', '3.2');
      expect(key).toBe(StandardsInformationKey.PCI_DSS_3_2);
    });

    it('should return the correct key for OWASP Top 10 2025', () => {
      const key = getStandardsInformationKeyFromRegistry('owaspTop10', '2025');
      expect(key).toBe(StandardsInformationKey.OWASP_TOP10_2025);
    });

    it('should return the correct key for OWASP Top 10 2021', () => {
      const key = getStandardsInformationKeyFromRegistry('owaspTop10', '2021');
      expect(key).toBe(StandardsInformationKey.OWASP_TOP10_2021);
    });

    it('should return the first match when version is not specified', () => {
      const key = getStandardsInformationKeyFromRegistry('owaspTop10');
      // Should return one of the OWASP Top 10 keys (typically the first/latest)
      expect(key).toBeDefined();
      expect(typeof key).toBe('string');
    });

    it('should return the first match when version does not exist', () => {
      const key = getStandardsInformationKeyFromRegistry('pciDss', '99.9');
      // Should fall back to first match
      expect([StandardsInformationKey.PCI_DSS_4_0, StandardsInformationKey.PCI_DSS_3_2]).toContain(
        key,
      );
    });

    it('should return input as-is for non-existent standard', () => {
      const key = getStandardsInformationKeyFromRegistry('non-existent-standard');
      expect(key).toBe('non-existent-standard');
    });

    it('should handle OWASP ASVS with versions', () => {
      const key50 = getStandardsInformationKeyFromRegistry('owaspAsvs', '5.0');
      expect(key50).toBe(StandardsInformationKey.OWASP_ASVS_5_0);

      const key40 = getStandardsInformationKeyFromRegistry('owaspAsvs', '4.0');
      expect(key40).toBe(StandardsInformationKey.OWASP_ASVS_4_0);
    });
  });

  describe('getStandardUrl', () => {
    it('should return the correct URL for OWASP ASVS', () => {
      const url = getStandardUrl('owaspAsvs');
      expect(url).toBe('https://owasp.org/www-project-application-security-verification-standard/');
    });

    it('should return the correct URL for OWASP Top 10', () => {
      const url = getStandardUrl('owaspTop10');
      expect(url).toBe('https://owasp.org/Top10/');
    });

    it('should return a year-independent reference URL for CWE', () => {
      const url = getStandardUrl('cweTop25');
      expect(url).toBe('https://cwe.mitre.org/top25/index.html');
    });

    it('should return undefined for standards without URL', () => {
      const url = getStandardUrl('sonarsourceSecurity');
      expect(url).toBeUndefined();
    });

    it('should return undefined for non-existent standard', () => {
      const url = getStandardUrl('non-existent-standard');
      expect(url).toBeUndefined();
    });
  });

  describe('getDefaultPdfStandards', () => {
    it('should include SonarSource Security', () => {
      const defaults = getDefaultPdfStandards();
      expect(defaults).toContain(StandardsInformationKey.SONARSOURCE);
    });

    it('should include the latest CWE Top 25 in correct format', () => {
      const defaults = getDefaultPdfStandards();
      const cweDefault = defaults.find((s) => s.startsWith('cweTop25-'));
      expect(cweDefault).toBeDefined();
      expect(cweDefault).toBe('cweTop25-2025');
      expect(defaults).not.toContain('cweTop25-2024');
    });

    it('should include the latest OWASP Top 10', () => {
      const defaults = getDefaultPdfStandards();
      const owaspKeys = [
        StandardsInformationKey.OWASP_TOP10_2025,
        StandardsInformationKey.OWASP_TOP10_2021,
        StandardsInformationKey.OWASP_TOP10,
      ];
      const hasOwaspDefault = defaults.some((s) =>
        owaspKeys.includes(s as StandardsInformationKey),
      );
      expect(hasOwaspDefault).toBe(true);
    });

    it('defaults to LLM 2026 while keeping 2025 available for custom selection', () => {
      const defaults = getDefaultPdfStandards();
      expect(defaults).toHaveLength(4);
      expect(defaults).toContain(StandardsInformationKey.OWASP_TOP10_FOR_LLM_2026);
      expect(defaults).not.toContain(StandardsInformationKey.OWASP_TOP10_FOR_LLM_2025);
    });
  });

  describe('generatePdfExportStandards', () => {
    it('should generate PDF export standards structure', () => {
      const pdfStandards = generatePdfExportStandards();
      expect(pdfStandards.length).toBeGreaterThan(0);
    });

    it('should have correct structure for each group', () => {
      const pdfStandards = generatePdfExportStandards();
      pdfStandards.forEach((group) => {
        expect(group).toHaveProperty('id');
        expect(group).toHaveProperty('label');
        expect(group).toHaveProperty('options');
        expect(Array.isArray(group.options)).toBe(true);
        expect(group.options.length).toBeGreaterThan(0);
      });
    });

    it('should create level options for OWASP ASVS', () => {
      const pdfStandards = generatePdfExportStandards();
      const owaspAsvsGroups = pdfStandards.filter((g) => g.id.startsWith('owaspAsvs-'));

      expect(owaspAsvsGroups.length).toBeGreaterThan(0);
      owaspAsvsGroups.forEach((group) => {
        expect(group.options).toHaveLength(3); // Three levels
        expect(group.options[0].label).toBe('Level 1');
        expect(group.options[1].label).toBe('Level 2');
        expect(group.options[2].label).toBe('Level 3');
      });
    });

    it('should group versioned standards correctly', () => {
      const pdfStandards = generatePdfExportStandards();
      const pciDssGroup = pdfStandards.find((g) => g.id === 'pciDss');

      expect(pciDssGroup).toBeDefined();
      expect(pciDssGroup?.options.length).toBeGreaterThanOrEqual(2); // At least 3.2 and 4.0
      expect(pciDssGroup?.options.some((o) => o.label === '4.0')).toBe(true);
      expect(pciDssGroup?.options.some((o) => o.label === '3.2')).toBe(true);
    });

    it('should format CWE Top 25 keys correctly', () => {
      const pdfStandards = generatePdfExportStandards();
      const cweGroup = pdfStandards.find((g) => g.id === 'cweTop25');

      expect(cweGroup).toBeDefined();
      cweGroup?.options.forEach((option) => {
        // CWE Top 25 PDF keys should be in format 'cweTop25-YYYY'
        expect(option.id).toMatch(/^cweTop25-\d{4}$/);
      });
    });

    it('should handle non-versioned standards correctly', () => {
      const pdfStandards = generatePdfExportStandards();
      const sonarGroup = pdfStandards.find((g) => g.id === 'sonarsourceSecurity-group');

      expect(sonarGroup).toBeDefined();
      expect(sonarGroup?.options.length).toBe(1);
      expect(sonarGroup?.options[0].id).toBe(StandardsInformationKey.SONARSOURCE);
    });

    it('should include all PDF-available standards', () => {
      const pdfStandards = generatePdfExportStandards();
      const allOptions = pdfStandards.flatMap((g) => g.options);

      // Should have options for all PDF-available standards
      expect(allOptions.length).toBeGreaterThan(0);
    });

    it('should create separate groups for each OWASP ASVS version', () => {
      const pdfStandards = generatePdfExportStandards();
      const asvsGroups = pdfStandards.filter((g) => g.id.startsWith('owaspAsvs-'));

      expect(asvsGroups.length).toBeGreaterThanOrEqual(2); // At least 4.0 and 5.0
      expect(asvsGroups.some((g) => g.id === 'owaspAsvs-4.0')).toBe(true);
      expect(asvsGroups.some((g) => g.id === 'owaspAsvs-5.0')).toBe(true);
    });

    it('should include OWASP Mobile Top 10 2024', () => {
      const pdfStandards = generatePdfExportStandards();
      const mobileGroup = pdfStandards.find((g) => g.id === 'owaspMobileTop10');

      expect(mobileGroup).toBeDefined();
      expect(mobileGroup?.options.some((o) => o.label === '2024')).toBe(true);
    });

    it('should offer both OWASP LLM versions with 2026 first', () => {
      const pdfStandards = generatePdfExportStandards();
      const llmGroup = pdfStandards.find((g) => g.id === 'owaspLlmTop10');

      expect(llmGroup).toBeDefined();
      expect(llmGroup?.options).toEqual([
        { id: 'owaspLlmTop10-2026', label: '2026' },
        { id: 'owaspLlmTop10-2025', label: '2025' },
      ]);
    });

    it('should include CASA standard', () => {
      const pdfStandards = generatePdfExportStandards();
      const casaGroup = pdfStandards.find((g) => g.id === 'casa-group');

      expect(casaGroup).toBeDefined();
      expect(casaGroup?.options.length).toBe(1);
    });

    it('should include STIG standards', () => {
      const pdfStandards = generatePdfExportStandards();
      const stigGroup = pdfStandards.find((g) => g.id === 'stig');

      expect(stigGroup).toBeDefined();
      expect(stigGroup?.options.length).toBeGreaterThanOrEqual(2); // V5R3 and V6
    });
  });

  describe('parseStandardsFromQuery', () => {
    const parseArrayOrEmpty = (value: unknown): string[] => {
      return Array.isArray(value) ? (value as string[]) : [];
    };

    it('should parse complianceStandards from query', () => {
      const sonarKey = 'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned';
      const query = {
        complianceStandards: `${sonarKey}=xss,sql-injection`,
      };
      const result = parseStandardsFromQuery(query, () => []);

      expect(result.sonarsourceSecurity).toEqual(['xss', 'sql-injection']);
    });

    it('should parse individual standard queryProp from query', () => {
      const query = { sonarsourceSecurity: ['xss'] };
      const result = parseStandardsFromQuery(query, parseArrayOrEmpty);

      expect(result.sonarsourceSecurity).toEqual(['xss']);
    });

    it('should populate empty arrays for standards not in query', () => {
      const query = { sonarsourceSecurity: ['xss'] };
      const result = parseStandardsFromQuery(query, parseArrayOrEmpty);

      expect(result['pciDss-4.0']).toEqual([]);
    });
  });

  describe('shouldOpenStandardsFacet', () => {
    it('should return true when standards facet is explicitly open', () => {
      const openFacets = { standards: true };
      expect(shouldOpenStandardsFacet(openFacets, {})).toBe(true);
    });

    it('should return true when filtered by VULNERABILITY type', () => {
      const openFacets = {};
      const query = { types: ['VULNERABILITY'] };
      expect(shouldOpenStandardsFacet(openFacets, query)).toBe(true);
    });

    it('should return true when a standard child facet is open', () => {
      const openFacets = { sonarsourceSecurity: true };
      const query = {};
      expect(shouldOpenStandardsFacet(openFacets, query)).toBe(true);
    });

    it('should return false when nothing opens it', () => {
      const openFacets = { standards: false };
      const query = {};
      expect(shouldOpenStandardsFacet(openFacets, query)).toBe(false);
    });
  });

  describe('shouldOpenStandardsChildFacet', () => {
    it('should return true when child facet is explicitly open', () => {
      const openFacets = { owaspTop10: true };
      expect(shouldOpenStandardsChildFacet(openFacets, {}, 'owaspTop10')).toBe(true);
    });

    it('should return true when parent is not closed and filter is active', () => {
      const openFacets = { standards: true };
      const query = { owaspTop10: ['A01'] };
      expect(shouldOpenStandardsChildFacet(openFacets, query, 'owaspTop10')).toBe(true);
    });

    it('should return false for CWE facet when not explicitly open and no filter', () => {
      const openFacets = {};
      const query = {};
      expect(shouldOpenStandardsChildFacet(openFacets, query, StandardsInformationKey.CWE)).toBe(
        false,
      );
    });

    it('should return false when parent is explicitly closed', () => {
      const openFacets = { standards: false, owaspTop10: true };
      expect(shouldOpenStandardsChildFacet(openFacets, {}, 'owaspTop10')).toBe(false);
    });
  });

  describe('shouldOpenSonarSourceSecurityFacet', () => {
    it('should return true when SonarSource Security child is explicitly open', () => {
      const openFacets = { [StandardsInformationKey.SONARSOURCE]: true };
      expect(shouldOpenSonarSourceSecurityFacet(openFacets, {})).toBe(true);
    });

    it('should return true when parent is open and no other child facet is open', () => {
      const openFacets = { standards: true };
      const query = {};
      expect(shouldOpenSonarSourceSecurityFacet(openFacets, query)).toBe(true);
    });

    it('should return false when parent is closed', () => {
      const openFacets = { standards: false, [StandardsInformationKey.SONARSOURCE]: true };
      expect(shouldOpenSonarSourceSecurityFacet(openFacets, {})).toBe(false);
    });
  });

  describe('mapOpenFacetsToBackendFacets', () => {
    it('should map frontend facet names to backend equivalents', () => {
      const openFacets = { languages: true, severities: true };
      const result = mapOpenFacetsToBackendFacets(openFacets, () => true);

      expect(result).toContain('languages');
      expect(result).toContain('severities');
    });

    it('should deduplicate complianceStandards from multiple standard facets', () => {
      const openFacets = {
        sonarsourceSecurity: true,
        'owaspTop10-2025': true,
        'pciDss-4.0': true,
      };
      const result = mapOpenFacetsToBackendFacets(openFacets, () => true);

      const complianceStandardsCount = result.filter((f) => f === 'complianceStandards').length;
      expect(complianceStandardsCount).toBe(1);
    });

    it('should filter facets using shouldRequest function', () => {
      const openFacets = { languages: true, severities: true };
      const result = mapOpenFacetsToBackendFacets(openFacets, (facet) => facet === 'languages');

      expect(result).toContain('languages');
      expect(result).not.toContain('severities');
    });

    it('should not include closed facets', () => {
      const openFacets = { languages: true, severities: false };
      const result = mapOpenFacetsToBackendFacets(openFacets, () => true);

      expect(result).toContain('languages');
      expect(result).not.toContain('severities');
    });
  });

  describe('buildComplianceStandards', () => {
    it('should build a compliance standards string from a query with values', () => {
      const query = { sonarsourceSecurity: ['xss', 'sql-injection'] };
      const result = buildComplianceStandards(query);

      expect(result).toBeDefined();
      expect(result).toContain('xss,sql-injection');
    });

    it('should combine multiple standards with &', () => {
      const query = {
        sonarsourceSecurity: ['xss'],
        cwe: ['CWE-79'],
      };
      const result = buildComplianceStandards(query);

      expect(result).toBeDefined();
      expect(result).toContain('xss');
      expect(result).toContain('CWE-79');
      expect(result).toContain('&');
    });

    it('should return undefined when no standards have values', () => {
      const query = { sonarsourceSecurity: [], cwe: [] };
      expect(buildComplianceStandards(query)).toBeUndefined();
    });

    it('should return undefined for an empty query', () => {
      expect(buildComplianceStandards({})).toBeUndefined();
    });

    it('should skip standards with empty arrays', () => {
      const query = {
        sonarsourceSecurity: ['xss'],
        cwe: [],
      };
      const result = buildComplianceStandards(query);

      expect(result).toBeDefined();
      expect(result).not.toContain('cwe');
    });
  });

  describe('parseComplianceStandards', () => {
    it('should parse a single standard group', () => {
      const backendKey = 'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned';
      const result = parseComplianceStandards(`${backendKey}=xss,sql-injection`);

      expect(result).toEqual({ sonarsourceSecurity: ['xss', 'sql-injection'] });
    });

    it('should parse multiple standard groups separated by &', () => {
      const sonarKey = 'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned';
      const cweKey = 'cwe_standard:urn:sonar-security-standard:cwe:standard:4.18';
      const result = parseComplianceStandards(`${sonarKey}=xss&${cweKey}=CWE-79,CWE-89`);

      expect(result.sonarsourceSecurity).toEqual(['xss']);
      expect(result.cwe).toEqual(['CWE-79', 'CWE-89']);
    });

    it('should return empty object for undefined input', () => {
      expect(parseComplianceStandards()).toEqual({});
    });

    it('should return empty object for empty string', () => {
      expect(parseComplianceStandards('')).toEqual({});
    });

    it('should skip groups with unknown backend keys', () => {
      const result = parseComplianceStandards('unknown_key=value1,value2');
      expect(result).toEqual({});
    });

    it('should skip malformed groups without =', () => {
      const result = parseComplianceStandards('malformed-no-equals');
      expect(result).toEqual({});
    });
  });

  describe('populateStandardsFromParsed', () => {
    it('should fill in empty arrays for all standards from an empty input', () => {
      const result = populateStandardsFromParsed({});

      STANDARDS_REGISTRY.forEach((standard) => {
        expect(result[standard.queryProp]).toEqual([]);
      });
    });

    it('should preserve parsed values and default others to empty arrays', () => {
      const parsed = { sonarsourceSecurity: ['xss'], cwe: ['CWE-79'] };
      const result = populateStandardsFromParsed(parsed);

      expect(result.sonarsourceSecurity).toEqual(['xss']);
      expect(result.cwe).toEqual(['CWE-79']);
      expect(result['pciDss-4.0']).toEqual([]);
    });
  });

  describe('buildComplianceStandards and parseComplianceStandards round-trip', () => {
    it('should round-trip a query through build and parse', () => {
      const query = {
        sonarsourceSecurity: ['xss', 'sql-injection'],
        cwe: ['CWE-79', 'CWE-89'],
        'pciDss-4.0': ['1', '2'],
      };

      const built = buildComplianceStandards(query);
      expect(built).toBeDefined();

      const parsed = populateStandardsFromParsed(parseComplianceStandards(built));

      expect(parsed.sonarsourceSecurity).toEqual(['xss', 'sql-injection']);
      expect(parsed.cwe).toEqual(['CWE-79', 'CWE-89']);
      expect(parsed['pciDss-4.0']).toEqual(['1', '2']);
    });

    it('should round-trip versioned OWASP standards', () => {
      const query = { 'owaspTop10-2025': ['A01', 'A02'] };

      const built = buildComplianceStandards(query);
      const parsed = populateStandardsFromParsed(parseComplianceStandards(built));

      expect(parsed['owaspTop10-2025']).toEqual(['A01', 'A02']);
    });
  });

  describe('mapBackendFacetKeyToQueryProp', () => {
    it('should map a known backend key to its query prop', () => {
      const result = mapBackendFacetKeyToQueryProp(
        'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned',
      );
      expect(result).toBe('sonarsourceSecurity');
    });

    it('should map PCI DSS 4.0 backend key', () => {
      const result = mapBackendFacetKeyToQueryProp(
        'pci_dss:urn:sonar-security-standard:pci:dss:4.0',
      );
      expect(result).toBe('pciDss-4.0');
    });

    it('should return the original key if not found', () => {
      expect(mapBackendFacetKeyToQueryProp('unknown-backend-key')).toBe('unknown-backend-key');
    });
  });

  describe('isComplianceStandardFacet', () => {
    it('should return true for known compliance standard facets', () => {
      expect(isComplianceStandardFacet('sonarsourceSecurity')).toBe(true);
      expect(isComplianceStandardFacet('cwe')).toBe(true);
      expect(isComplianceStandardFacet('pciDss-4.0')).toBe(true);
      expect(isComplianceStandardFacet('owaspTop10-2025')).toBe(true);
    });

    it('should return false for non-standard facets', () => {
      expect(isComplianceStandardFacet('languages')).toBe(false);
      expect(isComplianceStandardFacet('severities')).toBe(false);
      expect(isComplianceStandardFacet('unknown')).toBe(false);
    });
  });

  describe('getAllComplianceStandardFacets', () => {
    it('should return all queryProp values from the registry', () => {
      const facets = getAllComplianceStandardFacets();
      expect(facets).toHaveLength(STANDARDS_REGISTRY.length);
      expect(facets).toContain('sonarsourceSecurity');
      expect(facets).toContain('cwe');
      expect(facets).toContain('pciDss-4.0');
    });
  });

  describe('mapFacetToBackendName', () => {
    it('should map compliance standard facets to complianceStandards', () => {
      expect(mapFacetToBackendName('sonarsourceSecurity')).toBe('complianceStandards');
      expect(mapFacetToBackendName('cwe')).toBe('complianceStandards');
      expect(mapFacetToBackendName('owaspTop10-2025')).toBe('complianceStandards');
      expect(mapFacetToBackendName('pciDss-4.0')).toBe('complianceStandards');
    });

    it('should return the original facet name for non-standard facets', () => {
      expect(mapFacetToBackendName('languages')).toBe('languages');
      expect(mapFacetToBackendName('severities')).toBe('severities');
      expect(mapFacetToBackendName('tags')).toBe('tags');
    });
  });

  describe('buildComplianceStandardsForCategory', () => {
    it('should not modify SonarSource categories', () => {
      expect(buildComplianceStandardsForCategory('sonarsourceSecurity', 'sql-injection')).toBe(
        'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned=sql-injection',
      );
      expect(buildComplianceStandardsForCategory('sonarsourceSecurity', 'others')).toBe(
        'sonar_standard:urn:sonar-security-standard:sonar:standard:unversioned=others',
      );
    });

    it('should uppercase OWASP Top 10 2017 categories without zero-padding', () => {
      expect(buildComplianceStandardsForCategory('owaspTop10', 'a1')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2017=A1',
      );
      expect(buildComplianceStandardsForCategory('owaspTop10', 'a7')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2017=A7',
      );
      expect(buildComplianceStandardsForCategory('owaspTop10', 'a10')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2017=A10',
      );
    });

    it('should uppercase and zero-pad OWASP Top 10 2021 categories', () => {
      expect(buildComplianceStandardsForCategory('owaspTop10-2021', 'a1')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2021=A01',
      );
      expect(buildComplianceStandardsForCategory('owaspTop10-2021', 'a6')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2021=A06',
      );
      expect(buildComplianceStandardsForCategory('owaspTop10-2021', 'a10')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2021=A10',
      );
    });

    it('should strip extra leading zeros from input', () => {
      expect(buildComplianceStandardsForCategory('owaspTop10-2021', 'a01')).toBe(
        'owasp_top10:urn:sonar-security-standard:owasp:top10:2021=A01',
      );
    });

    it('should uppercase and zero-pad OWASP Mobile Top 10 categories', () => {
      expect(buildComplianceStandardsForCategory('owaspMobileTop10-2024', 'm1')).toBe(
        'owasp_mobile-top10:urn:sonar-security-standard:owasp:mobile-top10:2024=M01',
      );
      expect(buildComplianceStandardsForCategory('owaspMobileTop10-2024', 'm10')).toBe(
        'owasp_mobile-top10:urn:sonar-security-standard:owasp:mobile-top10:2024=M10',
      );
    });

    it('should add CWE- prefix to numeric CWE categories', () => {
      expect(buildComplianceStandardsForCategory('cwe', '79')).toBe(
        'cwe_standard:urn:sonar-security-standard:cwe:standard:4.18=CWE-79',
      );
    });

    it('should add CWE- prefix to year-specific CWE categories using registry backend key', () => {
      expect(buildComplianceStandardsForCategory('cwe-2025', '120')).toBe(
        'cwe_top25:urn:sonar-security-standard:cwe:top25:2025=CWE-120',
      );
      expect(buildComplianceStandardsForCategory('cwe-2024', '787')).toBe(
        'cwe_top25:urn:sonar-security-standard:cwe:top25:2024=CWE-787',
      );
    });

    it('should preserve existing CWE- prefix', () => {
      expect(buildComplianceStandardsForCategory('cwe', 'CWE-89')).toBe(
        'cwe_standard:urn:sonar-security-standard:cwe:standard:4.18=CWE-89',
      );
    });

    it('should preserve existing CWE- prefix case-insensitively', () => {
      expect(buildComplianceStandardsForCategory('cwe', 'cwe-89')).toBe(
        'cwe_standard:urn:sonar-security-standard:cwe:standard:4.18=cwe-89',
      );
    });

    it('should not modify PCI DSS categories', () => {
      expect(buildComplianceStandardsForCategory('pciDss-4.0', '1')).toBe(
        'pci_dss:urn:sonar-security-standard:pci:dss:4.0=1',
      );
    });

    it('should not modify STIG categories', () => {
      expect(buildComplianceStandardsForCategory('stig-ASD_V5R3', 'V-222607')).toBe(
        'stig_asd:urn:sonar-security-standard:stig:asd:v5=V-222607',
      );
    });

    it('should not modify CASA categories', () => {
      expect(buildComplianceStandardsForCategory('casa', 'CASA-1')).toBe(
        'casa_standard:urn:sonar-security-standard:casa:standard:unversioned=CASA-1',
      );
    });

    it('should return undefined for an unknown standard key', () => {
      expect(buildComplianceStandardsForCategory('unknownStandard', 'value')).toBeUndefined();
    });

    it('should return undefined when category is undefined', () => {
      expect(buildComplianceStandardsForCategory('sonarsourceSecurity', undefined)).toBeUndefined();
    });

    it('should produce output parseable by parseComplianceStandards for OWASP', () => {
      const result = buildComplianceStandardsForCategory('owaspTop10-2021', 'a3');
      const parsed = parseComplianceStandards(result);
      expect(parsed['owaspTop10-2021']).toEqual(['A03']);
    });

    it('should produce output parseable by parseComplianceStandards for CWE', () => {
      const result = buildComplianceStandardsForCategory('cwe', '79');
      const parsed = parseComplianceStandards(result);
      expect(parsed.cwe).toEqual(['CWE-79']);
    });

    it('should produce output parseable by parseComplianceStandards for year-specific CWE', () => {
      const result = buildComplianceStandardsForCategory('cwe-2024', '787');
      const parsed = parseComplianceStandards(result);
      expect(parsed['cwe-2024']).toEqual(['CWE-787']);
    });
  });

  describe('getStandardNavigationCategories', () => {
    it('tags security-only standards with the Security category', () => {
      expect(getStandardNavigationCategories(SecurityStandard.SONARSOURCE)).toEqual([
        ComplianceReportFilter.Security,
      ]);
      expect(getStandardNavigationCategories(SecurityStandard.CWE_TOP_25)).toEqual([
        ComplianceReportFilter.Security,
      ]);
      expect(getStandardNavigationCategories(SecurityStandard.OWASP_TOP10)).toEqual([
        ComplianceReportFilter.Security,
      ]);
    });

    it('tags regulatory standards with both Security and Regulatory', () => {
      const regulatory = [ComplianceReportFilter.Security, ComplianceReportFilter.Regulatory];

      expect(getStandardNavigationCategories(SecurityStandard.PCI_DSS)).toEqual(regulatory);
      expect(getStandardNavigationCategories(SecurityStandard.CRA)).toEqual(regulatory);
      expect(getStandardNavigationCategories(SecurityStandard.STIG)).toEqual(regulatory);
    });

    it('returns an empty list for an unknown standard', () => {
      expect(getStandardNavigationCategories('not-a-standard')).toEqual([]);
    });

    it('assigns at least one category to every registered security standard', () => {
      // Guards against a standard being added to the registry without a navigation tag,
      // which would silently drop it from the compliance report filter.
      getAllSecurityStandards().forEach((standard) => {
        expect(getStandardNavigationCategories(standard).length).toBeGreaterThan(0);
      });
    });
  });
});
