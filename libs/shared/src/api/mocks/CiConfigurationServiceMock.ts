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

import { http, HttpResponse } from 'msw';
import { API_V2_MOCKS_PREFIX } from '~adapters/helpers/urls';
import {
  CI_CONFIGURATION_STATUS_MAX_PROJECTS,
  isTerminalCiConfigurationRunStatus,
} from '../../helpers/ci-configuration';
import {
  CiConfigurationCapabilities,
  CiConfigurationItemStatus,
  CiConfigurationMergeRequestState,
  CiConfigurationProjectStatus,
  CiConfigurationProvider,
  CiConfigurationRun,
  CiConfigurationRunItem,
  CiConfigurationRunStatus,
  CiConfigurationSkipReason,
  CiConfigurationTriggerOn,
  CreateCiConfigurationRunRequest,
} from '../../types/ci-configuration';
import { HttpStatus } from '../../types/request';
import { AbstractServiceMock } from './AbstractServiceMock';

const CI_CONFIGURATION_PATH = `${API_V2_MOCKS_PREFIX}/onboarding/ci-configuration`;
const CI_CONFIGURATION_RUNS_PATH = `${CI_CONFIGURATION_PATH}/runs`;

export const CI_CONFIGURATION_MOCK_INVALID_TOKEN = 'test-only-invalid-value';
export const CI_CONFIGURATION_MOCK_TOKEN_ERROR = 'GitLab token is invalid or expired';
export const CI_CONFIGURATION_MOCK_DOP_SETTING_KEY = 'my-gitlab';

type MockOutcome = Pick<CiConfigurationRunItem, 'error' | 'skipReason' | 'status'>;

interface MockRun {
  items: CiConfigurationRunItem[];
  /** How many times the run was read: each read lets the run move on. */
  polls: number;
  run: CiConfigurationRun;
}

export const CI_CONFIGURATION_MOCK_CAPABILITIES: CiConfigurationCapabilities = {
  providers: [CiConfigurationProvider.Gitlab, CiConfigurationProvider.Github],
  runs: true,
  status: true,
};

export interface CiConfigurationServiceData {
  /** What the capabilities endpoint answers; null makes it answer 404, as an older server does. */
  capabilities: CiConfigurationCapabilities | null;
  /** What happens to a project once it is processed; opened (or "would open") when absent. */
  outcomes: Record<string, MockOutcome>;
  /** Platform each project is bound to, as reported by the status endpoint; GitLab when absent. */
  providers: Record<string, string>;
  /** Number of reads of a run until all its items are processed. */
  pollsToComplete: number;
  /** When set, every start request is refused with it, as a failed pre-flight check. */
  preflightError: string | null;
  /** Newest first. */
  runs: MockRun[];
  /** When set, the status endpoint fails with it. */
  statusError: HttpStatus | null;
  /** Merge request state per project key; projects without an entry have no merge request. */
  statuses: Record<string, Partial<Omit<CiConfigurationProjectStatus, 'projectKey'>>>;
}

export const CiConfigurationServiceDefaultDataset: CiConfigurationServiceData = {
  capabilities: CI_CONFIGURATION_MOCK_CAPABILITIES,
  outcomes: {},
  pollsToComplete: 2,
  preflightError: null,
  providers: {},
  runs: [],
  statusError: null,
  statuses: {},
};

interface SeedRun {
  dryRun?: boolean;
  id: string;
  /** Reads of the run that already happened, which decides how far it has got. */
  polls?: number;
  projectKeys: string[];
  /** GitLab when absent. */
  provider?: CiConfigurationProvider;
}

const GITHUB_UNSUPPORTED_OPTIONS_ERROR =
  'options.stage, options.allowFailure cannot be used with GitHub: they only apply to GitLab CI jobs.';
const GITHUB_SECRET_NAME = /^(?!github_)[a-z_]\w*$/i;
const GITLAB_TRIGGER_ERROR =
  "Invalid options.triggerOn 'PR': pull requests only exist on GitHub. Use MR, MAIN or BOTH for GitLab.";
const GITHUB_TRIGGER_ERROR =
  "Invalid options.triggerOn 'MR': merge requests only exist on GitLab. Use PR, MAIN or BOTH for GitHub.";

function toRepository(projectKey: string) {
  return `acme/${projectKey}`;
}

/**
 * Stateful stand-in for the CI configuration endpoints. A run does not move by itself: every read
 * of it processes a share of its items, so a test follows it from running to completed by polling.
 */
export class CiConfigurationServiceMock extends AbstractServiceMock<CiConfigurationServiceData> {
  /** Bodies of the start requests received, to check what was sent. Not part of the dataset. */
  startRequests: CreateCiConfigurationRunRequest[] = [];

  /** The project keys of each status request received, to check which projects were asked about. */
  statusRequests: string[][] = [];

  constructor(data: CiConfigurationServiceData = CiConfigurationServiceDefaultDataset) {
    super(data);
  }

  reset() {
    this.startRequests = [];
    this.statusRequests = [];
    super.reset();
  }

  setCapabilities = (capabilities: Partial<CiConfigurationCapabilities> | null) => {
    this.data.capabilities =
      capabilities === null ? null : { ...CI_CONFIGURATION_MOCK_CAPABILITIES, ...capabilities };
  };

  setStatus = (
    projectKey: string,
    state: CiConfigurationMergeRequestState,
    details: Partial<Omit<CiConfigurationProjectStatus, 'projectKey' | 'state'>> = {},
  ) => {
    this.data.statuses[projectKey] = { ...details, state };
  };

  setProvider = (projectKey: string, provider: string) => {
    this.data.providers[projectKey] = provider;
  };

  setStatusError = (statusError: HttpStatus | null) => {
    this.data.statusError = statusError;
  };

  setOutcomes = (outcomes: CiConfigurationServiceData['outcomes']) => {
    this.data.outcomes = outcomes;
  };

  setPollsToComplete = (pollsToComplete: number) => {
    this.data.pollsToComplete = pollsToComplete;
  };

  setPreflightError = (preflightError: string | null) => {
    this.data.preflightError = preflightError;
  };

  seedRun = ({
    dryRun = false,
    id,
    polls = 0,
    projectKeys,
    provider = CiConfigurationProvider.Gitlab,
  }: SeedRun) => {
    const mockRun = this.createRun(id, projectKeys, dryRun, provider);
    mockRun.polls = polls;
    this.process(mockRun);
    this.data.runs.unshift(mockRun);
  };

  getRun = (id: string) => this.data.runs.find(({ run }) => run.id === id)?.run;

  /** Takes a run to its end as the server does by itself, without anyone having read it. */
  finishRun = (id: string) => {
    const mockRun = this.findRun(id);

    if (mockRun !== undefined) {
      mockRun.polls = Math.max(mockRun.polls + 1, this.data.pollsToComplete);
      this.process(mockRun);
    }
  };

  private createRun(
    id: string,
    projectKeys: string[],
    dryRun: boolean,
    provider: CiConfigurationProvider,
  ): MockRun {
    const items = projectKeys.map<CiConfigurationRunItem>((projectKey) => ({
      error: null,
      mergeRequestUrl: null,
      projectKey,
      repository: toRepository(projectKey),
      skipReason: null,
      status: CiConfigurationItemStatus.Queued,
    }));

    const mockRun: MockRun = {
      items,
      polls: 0,
      run: {
        counts: { failed: 0, opened: 0, queued: 0, running: 0, skipped: 0, total: 0, wouldOpen: 0 },
        createdAt: '2026-01-01T10:00:00Z',
        createdBy: 'admin',
        dopSettingKey: CI_CONFIGURATION_MOCK_DOP_SETTING_KEY,
        dryRun,
        error: null,
        id,
        provider,
        skippedByReason: {},
        status: CiConfigurationRunStatus.Queued,
      },
    };
    this.recount(mockRun);

    return mockRun;
  }

  private resolveItem(
    item: CiConfigurationRunItem,
    dryRun: boolean,
    provider: CiConfigurationProvider,
  ): CiConfigurationRunItem {
    const key = item.projectKey ?? '';
    const outcome = this.data.outcomes[key];

    if (outcome !== undefined) {
      return { ...item, ...outcome };
    }

    return {
      ...item,
      mergeRequestUrl:
        provider === CiConfigurationProvider.Github
          ? `https://github.example.com/${item.repository}/pull/1`
          : `https://gitlab.example.com/${item.repository}/-/merge_requests/1`,
      status: dryRun ? CiConfigurationItemStatus.WouldOpen : CiConfigurationItemStatus.Opened,
    };
  }

  /** Moves the run on to what it looks like after `polls` reads, without ever going backwards. */
  private process(mockRun: MockRun) {
    const { run } = mockRun;

    if (isTerminalCiConfigurationRunStatus(run.status)) {
      return;
    }

    const total = mockRun.items.length;
    const resolvedCount = Math.min(
      total,
      Math.floor((mockRun.polls * total) / Math.max(this.data.pollsToComplete, 1)),
    );

    mockRun.items = mockRun.items.map((item, index) => {
      if (index < resolvedCount) {
        return item.status === CiConfigurationItemStatus.Queued ||
          item.status === CiConfigurationItemStatus.Running
          ? this.resolveItem(item, run.dryRun, run.provider)
          : item;
      }

      return index === resolvedCount && mockRun.polls > 0
        ? { ...item, status: CiConfigurationItemStatus.Running }
        : item;
    });

    this.recount(mockRun);

    if (mockRun.polls > 0) {
      run.startedAt = '2026-01-01T10:00:01Z';
      run.status = CiConfigurationRunStatus.Running;
    }

    if (resolvedCount === total && mockRun.polls > 0) {
      run.status = CiConfigurationRunStatus.Completed;
      run.finishedAt = '2026-01-01T10:00:09Z';
    }
  }

  private recount({ items, run }: MockRun) {
    const count = (status: CiConfigurationItemStatus) =>
      items.filter((item) => item.status === status).length;

    run.counts = {
      failed: count(CiConfigurationItemStatus.Failed),
      opened: count(CiConfigurationItemStatus.Opened),
      queued: count(CiConfigurationItemStatus.Queued),
      running: count(CiConfigurationItemStatus.Running),
      skipped: count(CiConfigurationItemStatus.Skipped),
      total: items.length,
      wouldOpen: count(CiConfigurationItemStatus.WouldOpen),
    };

    const skippedByReason: Partial<Record<CiConfigurationSkipReason, number>> = {};
    for (const { skipReason } of items) {
      if (skipReason !== null && skipReason !== undefined) {
        skippedByReason[skipReason] = (skippedByReason[skipReason] ?? 0) + 1;
      }
    }
    run.skippedByReason = skippedByReason;
  }

  /** The refusals of the options that depend on the platform, worded as the server does. */
  private validateOptions({ options = {}, provider }: CreateCiConfigurationRunRequest) {
    if (provider === CiConfigurationProvider.Gitlab) {
      return options.triggerOn === CiConfigurationTriggerOn.PullRequest
        ? GITLAB_TRIGGER_ERROR
        : undefined;
    }

    if (options.stage !== undefined || options.allowFailure === true) {
      return GITHUB_UNSUPPORTED_OPTIONS_ERROR;
    }

    if (options.triggerOn === CiConfigurationTriggerOn.MergeRequest) {
      return GITHUB_TRIGGER_ERROR;
    }

    if (
      options.sonarTokenVarName !== undefined &&
      !GITHUB_SECRET_NAME.test(options.sonarTokenVarName)
    ) {
      return `Invalid options.sonarTokenVarName '${options.sonarTokenVarName}'.`;
    }

    return undefined;
  }

  private findRun(id: string | readonly string[] | undefined) {
    return this.data.runs.find(({ run }) => run.id === id);
  }

  handlers = [
    http.get(`${CI_CONFIGURATION_PATH}/capabilities`, () => {
      if (this.data.capabilities === null) {
        return this.errorsWithStatus(HttpStatus.NotFound, 'Not found');
      }

      return this.ok(this.data.capabilities);
    }),

    http.get(`${CI_CONFIGURATION_PATH}/status`, ({ request }) => {
      // SQ-Cloud joins list values with commas where SQ-Server repeats the parameter.
      const projectKeys = this.getQueryParams(request)
        .getAll('projectKeys')
        .flatMap((value) => value.split(','));
      this.statusRequests.push(projectKeys);

      if (this.data.statusError !== null) {
        return this.errorsWithStatus(this.data.statusError, 'Status unavailable');
      }

      if (projectKeys.length === 0 || projectKeys.length > CI_CONFIGURATION_STATUS_MAX_PROJECTS) {
        return this.errorsWithStatus(HttpStatus.BadRequest, 'Between 1 and 100 projects expected');
      }

      return this.ok({
        projects: projectKeys.map<CiConfigurationProjectStatus>((projectKey) => ({
          mergeRequestUrl: null,
          provider: this.data.providers[projectKey] ?? CiConfigurationProvider.Gitlab,
          state: CiConfigurationMergeRequestState.None,
          stateSince: null,
          ...this.data.statuses[projectKey],
          projectKey,
        })),
      });
    }),

    http.post(CI_CONFIGURATION_RUNS_PATH, async ({ request }) => {
      const body = (await request.json()) as CreateCiConfigurationRunRequest;
      this.startRequests.push(body);

      if (this.data.preflightError !== null) {
        return this.errorsWithStatus(HttpStatus.BadRequest, this.data.preflightError);
      }

      if (body.credential.token === CI_CONFIGURATION_MOCK_INVALID_TOKEN) {
        return this.errorsWithStatus(HttpStatus.BadRequest, CI_CONFIGURATION_MOCK_TOKEN_ERROR);
      }

      if (body.selection.projectKeys.length === 0) {
        return this.errorsWithStatus(HttpStatus.BadRequest, 'No project selected');
      }

      const invalidOptions = this.validateOptions(body);
      if (invalidOptions !== undefined) {
        return this.errorsWithStatus(HttpStatus.BadRequest, invalidOptions);
      }

      const elsewhere = body.selection.projectKeys.filter(
        (key) => (this.data.providers[key] ?? CiConfigurationProvider.Gitlab) !== body.provider,
      );
      if (elsewhere.length > 0) {
        return this.errorsWithStatus(
          HttpStatus.BadRequest,
          `The selection mixes DevOps platforms: ${elsewhere.join(', ')} not bound to the platform of the run. Create one run per platform.`,
        );
      }

      const mockRun = this.createRun(
        `run-${this.data.runs.length + 1}`,
        body.selection.projectKeys,
        body.dryRun === true,
        body.provider,
      );
      this.data.runs.unshift(mockRun);

      return HttpResponse.json(
        { id: mockRun.run.id, status: CiConfigurationRunStatus.Queued },
        { status: HttpStatus.Accepted },
      );
    }),

    http.get(CI_CONFIGURATION_RUNS_PATH, ({ request }) => {
      const pageSize = Number(this.getQueryParams(request).get('pageSize') ?? '20');

      return this.ok({ runs: this.data.runs.slice(0, pageSize).map(({ run }) => run) });
    }),

    http.get(`${CI_CONFIGURATION_RUNS_PATH}/:runId`, ({ params }) => {
      const mockRun = this.findRun(params.runId);

      if (mockRun === undefined) {
        return this.errorsWithStatus(HttpStatus.NotFound, 'Run not found');
      }

      mockRun.polls += 1;
      this.process(mockRun);

      return this.ok(mockRun.run);
    }),

    http.get(`${CI_CONFIGURATION_RUNS_PATH}/:runId/items`, ({ params, request }) => {
      const mockRun = this.findRun(params.runId);

      if (mockRun === undefined) {
        return this.errorsWithStatus(HttpStatus.NotFound, 'Run not found');
      }

      const query = this.getQueryParams(request);
      const statuses = query.getAll('status');
      const pageIndex = Number(query.get('pageIndex') ?? '1');
      const pageSize = Number(this.overridePageSize ?? query.get('pageSize') ?? '50');

      const matching = mockRun.items.filter(
        ({ status }) => statuses.length === 0 || statuses.includes(status),
      );
      const start = (pageIndex - 1) * pageSize;

      return this.ok({
        items: matching.slice(start, start + pageSize),
        page: { pageIndex, pageSize, total: matching.length },
      });
    }),

    http.post(`${CI_CONFIGURATION_RUNS_PATH}/:runId/cancel`, ({ params }) => {
      const mockRun = this.findRun(params.runId);

      if (mockRun === undefined) {
        return this.errorsWithStatus(HttpStatus.NotFound, 'Run not found');
      }

      if (!isTerminalCiConfigurationRunStatus(mockRun.run.status)) {
        mockRun.items = mockRun.items.map((item) =>
          item.status === CiConfigurationItemStatus.Queued
            ? {
                ...item,
                error: 'cancelled',
                skipReason: null,
                status: CiConfigurationItemStatus.Skipped,
              }
            : item,
        );
        mockRun.run.status = CiConfigurationRunStatus.Cancelled;
        mockRun.run.finishedAt = '2026-01-01T10:00:05Z';
        this.recount(mockRun);
      }

      return new HttpResponse(null, { status: HttpStatus.NoContent });
    }),
  ];
}

/** For suites that are not about CI configuration: the server does not serve its capabilities. */
export function createUnavailableCiConfigurationServiceMock() {
  return new CiConfigurationServiceMock({
    ...CiConfigurationServiceDefaultDataset,
    capabilities: null,
  });
}
