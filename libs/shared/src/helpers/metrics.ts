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

import { Metric } from '../types/measures';
import { MetricKey, MetricType } from '../types/metrics';

export function isValidPercentageMetric(metric: Metric, value: string) {
  const floatValue = Number(value);
  return (
    metric.type === MetricType.Percent &&
    !Number.isNaN(floatValue) &&
    floatValue >= 0 &&
    floatValue <= 100
  );
}

export const ISSUE_SEVERITY_METRICS = new Set([
  MetricKey.new_bugs_severity,
  MetricKey.new_vulnerabilities_severity,
  MetricKey.new_code_smells_severity,
]);

export const MQR_SEVERITY_METRICS = new Set([
  MetricKey.new_maintainability_issue_severity,
  MetricKey.new_reliability_issue_severity,
  MetricKey.new_security_issue_severity,
  MetricKey.maintainability_issue_severity,
  MetricKey.reliability_issue_severity,
  MetricKey.security_issue_severity,
]);

export function isIssueSeverityMetric(metricKey: string): boolean {
  return (
    ISSUE_SEVERITY_METRICS.has(metricKey as MetricKey) ||
    MQR_SEVERITY_METRICS.has(metricKey as MetricKey)
  );
}

export function isMqrSeverityMetric(metricKey: string): boolean {
  return MQR_SEVERITY_METRICS.has(metricKey as MetricKey);
}

const COVERAGE_METRICS = new Set<string>([
  MetricKey.coverage,
  MetricKey.line_coverage,
  MetricKey.branch_coverage,
  MetricKey.lines_to_cover,
  MetricKey.uncovered_lines,
  MetricKey.conditions_to_cover,
  MetricKey.uncovered_conditions,
]);

export function isCoverageMetric(metricKey: string): boolean {
  return COVERAGE_METRICS.has(metricKey);
}

/**
 * Declared by the sonar-architecture plugin, in display order.
 */
export const ARCHITECTURE_METRICS = [
  MetricKey.architecture_coverage,
  MetricKey.architecture_issues,
  MetricKey.architecture_deviation_density,
  MetricKey.architecture_strong_tangle_density,
  MetricKey.architecture_weak_tangle_density,
  MetricKey.architecture_oversize_density,
  MetricKey.architecture_split_density,
] as const;

const NO_MEASURES_DRILLDOWN_METRIC_KEYS = new Set<string>(ARCHITECTURE_METRICS);

export function hasNoMeasuresDrilldown(metricKey: string): boolean {
  return NO_MEASURES_DRILLDOWN_METRIC_KEYS.has(metricKey);
}

export function isAicaMetric(metricKey: string): boolean {
  return metricKey.endsWith('_with_aica') || metricKey.endsWith('_without_aica');
}

export function getMetricKeyForScope(
  metricKey: MetricKey,
  isScopeNew: boolean,
): MetricKey | string {
  if (!isScopeNew || metricKey.startsWith('new_')) {
    return metricKey;
  }
  if (metricKey === MetricKey.sqale_rating) {
    return MetricKey.new_maintainability_rating;
  }
  return `new_${metricKey}`;
}

export function parsePortfolioMetricDirection(direction: string | undefined): number | undefined {
  if (direction === undefined) {
    return undefined;
  }

  const parsedDirection = Number.parseFloat(direction);
  return Number.isNaN(parsedDirection) ? undefined : parsedDirection;
}

// Issue severity metrics are typed as INT in the backend
// They should be converted to a new custom type 'ISSUE_SEVERITY' to be rendered differently.
export function augmentMetricsForIssueSeverity(metrics: Metric[]): Metric[] {
  return metrics.map((metric) => {
    if (isIssueSeverityMetric(metric.key)) {
      return { ...metric, type: MetricType.IssueSeverity };
    }
    return metric;
  });
}
