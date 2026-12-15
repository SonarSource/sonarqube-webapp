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

import { AgentRuleEngine, IssueProducer, IssueTransition } from '../types/issues';

const AGENT_RULE_ENGINES = new Map<string, AgentRuleEngine>(
  Object.values(AgentRuleEngine).map((engine) => [engine, engine]),
);
const EXTERNAL_RULE_REPO_PREFIX = 'external_';

function getAgentRuleEngine(externalRuleEngine?: string): AgentRuleEngine | undefined {
  return externalRuleEngine ? AGENT_RULE_ENGINES.get(externalRuleEngine.toLowerCase()) : undefined;
}

/** Producer is authoritative; legacy identifiers support older core responses. */
export function isHunterAgentIssue(issue: {
  externalRuleEngine?: string;
  producer?: IssueProducer;
  rule?: string;
}) {
  if (issue.producer !== undefined) {
    return issue.producer === IssueProducer.HunterAgent;
  }

  return (
    isHunterAgentRuleEngine(issue.externalRuleEngine) ||
    (issue.rule !== undefined && isHunterAgentRuleKey(issue.rule))
  );
}

const AGENTIC_PRODUCERS = new Set<IssueProducer>([
  IssueProducer.HunterAgent,
  IssueProducer.SunsetRadar,
  IssueProducer.ReliabilityAgent,
]);

/**
 * Agentic findings (Hunter Agent, Sunset Radar, Reliability Agent) have no language and may have
 * no rule. Producer is authoritative; legacy identifiers support older core responses.
 */
export function isAgenticIssue(issue: {
  externalRuleEngine?: string;
  producer?: IssueProducer;
  rule?: string;
}) {
  if (issue.producer !== undefined) {
    return AGENTIC_PRODUCERS.has(issue.producer);
  }

  return isHunterAgentIssue(issue) || isAgentFindingRuleEngine(issue.externalRuleEngine);
}

/**
 * Key of the agent language policy for a Sunset Radar or Reliability Agent finding. Hunter Agent
 * and scanner issues have none.
 */
export function getAgentFindingPolicyKey(issue: {
  externalRuleEngine?: string;
  producer?: IssueProducer;
  rule?: string;
}): AgentRuleEngine.SunsetRadar | AgentRuleEngine.ReliabilityAgent | undefined {
  if (issue.producer === IssueProducer.SunsetRadar) {
    return AgentRuleEngine.SunsetRadar;
  }
  if (issue.producer === IssueProducer.ReliabilityAgent) {
    return AgentRuleEngine.ReliabilityAgent;
  }
  if (issue.producer !== undefined || isHunterAgentIssue(issue)) {
    return undefined;
  }
  const engine = getAgentRuleEngine(issue.externalRuleEngine);
  return engine === AgentRuleEngine.SunsetRadar || engine === AgentRuleEngine.ReliabilityAgent
    ? engine
    : undefined;
}

export function isReliabilityAgentIssue(issue: { producer?: IssueProducer }) {
  return issue.producer === IssueProducer.ReliabilityAgent;
}

/**
 * Name of the engine to display as a badge for an issue: its external rule engine, or Hunter Agent
 * or Reliability Agent for issues recognised through their producer (they have no external rule
 * engine).
 */
export function getIssueEngineBadgeName(issue: {
  externalRuleEngine?: string;
  producer?: IssueProducer;
  rule?: string;
}) {
  if (issue.externalRuleEngine) {
    return issue.externalRuleEngine;
  }

  if (isHunterAgentIssue(issue)) {
    return AgentRuleEngine.HunterAgent;
  }

  return isReliabilityAgentIssue(issue) ? AgentRuleEngine.ReliabilityAgent : undefined;
}

export function isTransitionVisible(transition: IssueTransition) {
  return transition !== IssueTransition.WontFix && transition !== IssueTransition.Resolve;
}

export function transitionRequiresComment(transition: IssueTransition) {
  return [IssueTransition.Accept, IssueTransition.FalsePositive].includes(transition);
}

// Primary transitions are listed first, in this order. The others follow in enum order.
const PRIMARY_TRANSITION_ORDER = [
  IssueTransition.Confirm,
  IssueTransition.Snooze,
  IssueTransition.Accept,
  IssueTransition.FalsePositive,
];

export function orderIssueTransitions(transitions: IssueTransition[]) {
  const order = [
    ...PRIMARY_TRANSITION_ORDER,
    ...Object.values(IssueTransition).filter((t) => !PRIMARY_TRANSITION_ORDER.includes(t)),
  ];
  return transitions.sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

export function isHunterAgentRuleEngine(externalRuleEngine?: string) {
  return getAgentRuleEngine(externalRuleEngine) === AgentRuleEngine.HunterAgent;
}

export function isReliabilityAgentRuleEngine(externalRuleEngine?: string) {
  return getAgentRuleEngine(externalRuleEngine) === AgentRuleEngine.ReliabilityAgent;
}

/**
 * Issues that an agent other than Hunter creates with their own issue-specific rule description.
 * Hunter Agent issues are detected by `isHunterAgentIssue`.
 */
export function isAgentFindingRuleEngine(externalRuleEngine?: string) {
  const engine = getAgentRuleEngine(externalRuleEngine);
  return engine === AgentRuleEngine.ReliabilityAgent || engine === AgentRuleEngine.SunsetRadar;
}

/** Agent findings whose file could not be resolved are attached to the branch itself */
export function isAgentFindingAttachedToBranch(issue: {
  component: string;
  externalRuleEngine?: string;
  producer?: IssueProducer;
  projectKey: string;
  rule?: string;
}) {
  return isAgenticIssue(issue) && issue.component === issue.projectKey;
}

export function getExternalRuleKey(ruleKey: string) {
  return ruleKey.startsWith(EXTERNAL_RULE_REPO_PREFIX)
    ? ruleKey.slice(EXTERNAL_RULE_REPO_PREFIX.length)
    : ruleKey;
}

export function isHunterAgentRuleKey(ruleKey: string) {
  return getExternalRuleKey(ruleKey).toLowerCase().startsWith(`${AgentRuleEngine.HunterAgent}:`);
}
