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

import type { GenericSchema } from 'valibot';
import * as v from 'valibot';
import { SoftwareImpactSeverity, SoftwareQuality } from '~shared/types/clean-code-taxonomy';

// Shared by both v0 and v1 widget schemas; changes here affect how persisted V0 payloads parse.
export type Position = {
  x: number;
  y: number;
};

export type Dimensions = {
  height: number;
  width: number;
};

export const positionSchema = v.object({
  x: v.number(),
  y: v.number(),
}) satisfies GenericSchema<unknown, Position>;

export const dimensionsSchema = v.object({
  height: v.number(),
  width: v.number(),
}) satisfies GenericSchema<unknown, Dimensions>;

export enum IssueStatus {
  Open = 'OPEN',
  Confirmed = 'CONFIRMED',
  Accepted = 'ACCEPTED',
  FalsePositive = 'FALSE_POSITIVE',
}

export interface MeasureFilters {
  impactSeverities?: SoftwareImpactSeverity[];
  impactSoftwareQuality?: SoftwareQuality;
  issueStatus?: IssueStatus;
  issueStatuses?: IssueStatus[];
}

export const issueStatusesSchema = v.optional(v.pipe(v.array(v.enum(IssueStatus)), v.minLength(1)));

export const measureFiltersSchema = v.object({
  impactSeverities: v.optional(v.array(v.enum(SoftwareImpactSeverity))),
  impactSoftwareQuality: v.optional(v.enum(SoftwareQuality)),
  issueStatus: v.optional(v.enum(IssueStatus)),
  issueStatuses: issueStatusesSchema,
}) satisfies GenericSchema<unknown, MeasureFilters>;

export enum DashboardMetricType {
  Raw = 'raw', // Traditional metrics, directly reflected in backend (e.g. violations, coverage, etc.)
  Rich = 'rich', // "Enriched" metrics, supporting advanced filtering
  IssueResolution = 'issueResolution', // Issue resolution metrics (MTTR, RECENT_MTTR, RESOLVED_ISSUES)
  IssueDensity = 'issueDensity', // Issue density metric (issues per 1K LOC), backed by issue-density-history API
  ScaResolution = 'scaResolution', // SCA resolution metric backed by the SCA resolution history API
}

export const LineChartGroupBy = {
  None: 'none',
  Rule: 'rule',
  Severity: 'severity',
  SoftwareQuality: 'softwareQuality',
  Status: 'status',
} as const;

export type LineChartGroupByValue = (typeof LineChartGroupBy)[keyof typeof LineChartGroupBy];

export const lineChartGroupBySchema = v.enum(LineChartGroupBy) satisfies GenericSchema<
  unknown,
  LineChartGroupByValue
>;

export const DEFAULT_LINE_CHART_GROUP_BY: LineChartGroupByValue = LineChartGroupBy.None;

export enum HistoryRange {
  All = '99',
  Last12Months = '12',
  Last6Months = '6',
  Last3Months = '3',
  LastMonth = '1',
}

export enum IssueSlice {
  ImpactSoftwareQualities = 'impactSoftwareQualities',
  ImpactSeverities = 'impactSeverities',
  CleanCodeAttributeCategories = 'cleanCodeAttributeCategories',
  IssueStatuses = 'issueStatuses',
  Languages = 'languages',
  Rules = 'rules',
}

export enum IssueFilter {
  Security = 'security',
  Reliability = 'reliability',
  Maintainability = 'maintainability',
}

export enum LineSlice {
  Language = 'language',
  Coverage = 'coverage',
  Duplications = 'duplications',
}

/** Slices for project-count pie/donut charts (portfolio quality gate distribution). */
export enum ProjectSlice {
  Status = 'status',
}
