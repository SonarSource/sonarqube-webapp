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

export enum IssueProducer {
  Scanner = 'SCANNER',
  HunterAgent = 'HUNTER_AGENT',
  SunsetRadar = 'SUNSET_RADAR',
  ReliabilityAgent = 'RELIABILITY_AGENT',
}

export enum AgentRuleEngine {
  HunterAgent = 'hunter-agent',
  ReliabilityAgent = 'reliability-agent',
  SunsetRadar = 'sunset-radar',
}

/** Scanner responses carry a rule; older responses may omit the producer entirely. */
export interface ScannerIssueIdentity {
  producer: IssueProducer.Scanner;
  rule: string;
}

/** Agent findings may be self-describing or backed by a legacy rule. */
export interface AgentIssueIdentity {
  producer: IssueProducer.HunterAgent | IssueProducer.SunsetRadar | IssueProducer.ReliabilityAgent;
  rule?: string;
}

/** Do not infer scanner identity from an absent producer: legacy Hunter issues omit it too. */
export interface LegacyIssueIdentity {
  producer?: undefined;
  rule?: string;
}

export type IssueIdentity = ScannerIssueIdentity | AgentIssueIdentity | LegacyIssueIdentity;

// Keep this enum in the correct order (most severe to least severe).
export enum IssueSeverity {
  Blocker = 'BLOCKER',
  Critical = 'CRITICAL',
  Major = 'MAJOR',
  Minor = 'MINOR',
  Info = 'INFO',
}

/**
 * Issue statuses used on SonarCloud and in shared frontend types.
 * SonarQube Server also supports `IN_SANDBOX` for the issues sandbox; that value is defined on
 * `IssueStatus` in `libs/sq-server-commons` (not here).
 */
export enum IssueStatus {
  Open = 'OPEN',
  Fixed = 'FIXED',
  Confirmed = 'CONFIRMED',
  Accepted = 'ACCEPTED',
  Deferred = 'DEFERRED',
  FalsePositive = 'FALSE_POSITIVE',
}

export const FILTERABLE_CODE_ISSUE_STATUSES = [
  IssueStatus.Open,
  IssueStatus.Confirmed,
  IssueStatus.Accepted,
  IssueStatus.FalsePositive,
] as const;

// The display order is defined by orderIssueTransitions in helpers/issues.ts, not by the
// position in this enum alone.
export enum IssueTransition {
  // Experimenting, Feature Flag is backend. UI-facing name is "Snooze"; the value stays 'defer'
  // to match the existing backend/API contract (do_transition, issue.transitions, etc.).
  Snooze = 'defer',
  UnConfirm = 'unconfirm',
  Reopen = 'reopen',
  Accept = 'accept',
  FalsePositive = 'falsepositive',
  Confirm = 'confirm',
  Resolve = 'resolve',
  WontFix = 'wontfix',
}
