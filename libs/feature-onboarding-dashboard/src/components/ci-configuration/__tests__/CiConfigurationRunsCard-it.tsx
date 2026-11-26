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

import { waitFor } from '@testing-library/react';
import { useCanCreateProjects } from '~adapters/helpers/useCanCreateProjects';
import { trackRequestedUrls } from '~shared/api/mocks/server';
import { mockLoggedInUser } from '~shared/helpers/mocks/users';
import { renderWithRouter } from '~shared/helpers/test-utils';
import { byRole, byText } from '~shared/helpers/testSelector';
import { CiConfigurationRunResume } from '../CiConfigurationRunResume';
import { CiConfigurationRunsCard } from '../CiConfigurationRunsCard';
import {
  CiCapabilitiesSettledMarker,
  setupCiConfigurationMocks,
  ui,
} from './ciConfigurationTestSetup';

jest.mock('~adapters/helpers/useCanCreateProjects', () => ({
  useCanCreateProjects: jest.fn(),
}));

const { ciConfigurationMock } = setupCiConfigurationMocks();

const PREFIX = 'onboarding_dashboard.ci_configuration';

const cardUi = {
  runsTable: byRole('table', { name: `${PREFIX}.runs.title` }),
  viewButton: byRole('button', { name: `${PREFIX}.runs.view` }),
  dryRunLabel: byText(`${PREFIX}.runs.dry_run`),
};

let tracking: ReturnType<typeof trackRequestedUrls>;

beforeEach(() => {
  jest.mocked(useCanCreateProjects).mockReturnValue(true);
  tracking = trackRequestedUrls();
});

afterEach(() => {
  tracking.stopTracking();
});

const runsRequestCount = () =>
  tracking.requestedUrls.filter((url) => url.includes('/ci-configuration/runs?')).length;

function renderCard() {
  return renderWithRouter(
    <>
      <CiConfigurationRunsCard />
      <CiConfigurationRunResume />
      <CiCapabilitiesSettledMarker />
    </>,
    { initialCurrentUser: mockLoggedInUser({ login: 'luke' }) },
  );
}

describe('CiConfigurationRunsCard', () => {
  it('lists a finished run with its outcome', async () => {
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a', 'gl-b'] });

    renderCard();

    expect(await cardUi.runsTable.find()).toBeInTheDocument();
    expect(await ui.runStatus('completed').find()).toBeInTheDocument();
    expect(cardUi.viewButton.getAll()).toHaveLength(1);
  });

  it('marks a dry run as such', async () => {
    ciConfigurationMock.seedRun({
      dryRun: true,
      id: 'run-dry',
      polls: 5,
      projectKeys: ['gl-a'],
    });

    renderCard();

    expect(await cardUi.dryRunLabel.find()).toBeInTheDocument();
  });

  it('reopens the results of a run from the list', async () => {
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a', 'gl-b'] });

    const { user } = renderCard();

    await user.click(await cardUi.viewButton.find());

    expect(await ui.runModal.find()).toBeInTheDocument();
    expect(await ui.resultRow('acme/gl-a').find()).toBeInTheDocument();
  });

  it('renders nothing while no run has been started', async () => {
    renderCard();

    await waitFor(() => {
      expect(runsRequestCount()).toBeGreaterThan(0);
    });
    expect(cardUi.runsTable.query()).not.toBeInTheDocument();
  });

  it('renders nothing, and asks for no run, while the server cannot run CI configurations', async () => {
    ciConfigurationMock.setCapabilities({ runs: false });
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a'] });

    renderCard();

    expect(await ui.capabilitiesSettled.find()).toBeInTheDocument();
    expect(cardUi.runsTable.query()).not.toBeInTheDocument();
    expect(runsRequestCount()).toBe(0);
  });

  it('renders nothing when the capabilities cannot be read', async () => {
    ciConfigurationMock.setCapabilities(null);
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a'] });

    renderCard();

    expect(await ui.capabilitiesSettled.find()).toBeInTheDocument();
    expect(cardUi.runsTable.query()).not.toBeInTheDocument();
    expect(runsRequestCount()).toBe(0);
  });

  it('does not reopen the run named in the address while runs are off', async () => {
    ciConfigurationMock.setCapabilities({ runs: false });
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a'] });

    renderWithRouter(
      <>
        <CiConfigurationRunResume />
        <CiCapabilitiesSettledMarker />
      </>,
      {
        initialCurrentUser: mockLoggedInUser({ login: 'luke' }),
        initialEntries: ['/?ciRun=run-done'],
      },
    );

    expect(await ui.capabilitiesSettled.find()).toBeInTheDocument();
    expect(ui.runModal.query()).not.toBeInTheDocument();
  });

  it('renders nothing for a reader who cannot create projects', () => {
    jest.mocked(useCanCreateProjects).mockReturnValue(false);
    ciConfigurationMock.seedRun({ id: 'run-done', polls: 5, projectKeys: ['gl-a'] });

    renderCard();

    expect(cardUi.runsTable.query()).not.toBeInTheDocument();
    expect(runsRequestCount()).toBe(0);
  });
});
