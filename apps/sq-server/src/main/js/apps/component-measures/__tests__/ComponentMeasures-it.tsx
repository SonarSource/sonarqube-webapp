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

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { omit, times } from 'lodash';
import { byLabelText, byRole, byTestId, byText } from '~shared/helpers/testSelector';
import { ComponentQualifier } from '~shared/types/component';
import { Metric } from '~shared/types/measures';
import { MetricKey } from '~shared/types/metrics';
import BranchesServiceMock from '~sq-server-commons/api/mocks/BranchesServiceMock';
import ComponentsServiceMock from '~sq-server-commons/api/mocks/ComponentsServiceMock';
import IssuesServiceMock from '~sq-server-commons/api/mocks/IssuesServiceMock';
import { MeasuresServiceMock } from '~sq-server-commons/api/mocks/MeasuresServiceMock';
import { ModeServiceMock } from '~sq-server-commons/api/mocks/ModeServiceMock';
import { mockComponent } from '~sq-server-commons/helpers/mocks/component';
import { DEFAULT_METRICS } from '~sq-server-commons/helpers/mocks/metrics';
import { mockMeasure, mockMetric } from '~sq-server-commons/helpers/testMocks';
import { renderAppWithComponentContext } from '~sq-server-commons/helpers/testReactTestingUtils';
import { ComponentContextShape } from '~sq-server-commons/types/component';
import { Feature } from '~sq-server-commons/types/features';
import { Mode } from '~sq-server-commons/types/mode';
import routes from '../routes';
// Eagerly load the lazy-loaded ComponentMeasuresApp chunk so its
// transform + module-eval cost is paid at module-load time, outside the findBy
// timeout window. Prevents cold-transform-cache flakes on the first test in CI.
import '../components/ComponentMeasuresApp';

jest.mock('lodash', () => {
  const lodash = jest.requireActual<typeof import('lodash')>('lodash');

  return {
    ...lodash,
    throttle: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
  };
});

jest.mock('~sq-server-commons/api/metrics', () => {
  const { DEFAULT_METRICS } = jest.requireActual<Record<string, Record<string, Metric>>>(
    '~sq-server-commons/helpers/mocks/metrics',
  );
  const { MetricKey } = jest.requireActual<Record<string, MetricKey>>('~shared/types/metrics');
  const metrics = Object.values(MetricKey).map(
    (key: MetricKey) => DEFAULT_METRICS[key] ?? mockMetric({ key }),
  );
  return {
    getAllMetrics: jest.fn<Promise<Metric[]>, []>().mockResolvedValue(metrics),
  };
});

const componentsHandler = new ComponentsServiceMock();
const measuresHandler = new MeasuresServiceMock();
const issuesHandler = new IssuesServiceMock();
const branchHandler = new BranchesServiceMock();
const modeHandler = new ModeServiceMock();

afterEach(() => {
  componentsHandler.reset();
  measuresHandler.reset();
  issuesHandler.reset();
  branchHandler.reset();
  modeHandler.reset();
});

describe('rendering', () => {
  it('should correctly render the default overview and navigation', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp();

    // Overview.
    expect(await ui.seeDataAsListLink.find(undefined, { timeout: 10000 })).toBeInTheDocument();
    expect(ui.overviewDomainLink.get()).toHaveAttribute('aria-current', 'true');
    expect(ui.bubbleChart.get()).toBeInTheDocument();
    expect(ui.bubbleChart.byRole('link').getAll()).toHaveLength(8);
    expect(ui.newCodePeriodTxt.get()).toBeInTheDocument();

    // Sidebar.
    expect(ui.reliabilityDomainBtn.get()).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Reliability' })).toBeInTheDocument();
    expect(ui.securityDomainBtn.get()).toBeInTheDocument();
    expect(ui.securityReviewDomainBtn.get()).toBeInTheDocument();
    expect(ui.maintainabilityDomainBtn.get()).toBeInTheDocument();
    expect(ui.coverageDomainBtn.get()).toBeInTheDocument();
    expect(ui.duplicationsDomainBtn.get()).toBeInTheDocument();
    expect(ui.sizeDomainBtn.get()).toBeInTheDocument();
    expect(ui.complexityDomainBtn.get()).toBeInTheDocument();
    expect(ui.issuesDomainBtn.get()).toBeInTheDocument();

    // Check one of the domains.
    await user.click(ui.maintainabilityDomainBtn.get());
    [
      'component_measures.metric.new_software_quality_maintainability_issues.name 5',
      'Added Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio on New Code 1.0%',
      'Maintainability Rating on New Code metric.has_rating_X.D metric.software_quality_maintainability_rating.tooltip.D.0.0%',
      'component_measures.metric.software_quality_maintainability_issues.name 2',
      'Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio 1.0%',
      'Maintainability Rating metric.has_rating_X.D metric.software_quality_maintainability_rating.tooltip.D.0.0%',
      'Effort to Reach Maintainability Rating A work_duration.x_minutes.1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
  });

  it('should correctly render the default overview and navigation in legacy mode', async () => {
    modeHandler.setMode(Mode.Standard);
    const { ui, user } = getPageObject();
    renderMeasuresApp();

    // Overview.
    expect(await ui.seeDataAsListLink.find()).toBeInTheDocument();
    expect(ui.overviewDomainLink.get()).toHaveAttribute('aria-current', 'true');
    expect(ui.bubbleChart.get()).toBeInTheDocument();
    expect(ui.bubbleChart.byRole('link').getAll()).toHaveLength(8);
    expect(ui.newCodePeriodTxt.get()).toBeInTheDocument();

    // Sidebar.
    expect(ui.reliabilityDomainBtn.get()).toBeInTheDocument();
    expect(ui.securityDomainBtn.get()).toBeInTheDocument();
    expect(ui.securityReviewDomainBtn.get()).toBeInTheDocument();
    expect(ui.maintainabilityDomainBtn.get()).toBeInTheDocument();
    expect(ui.coverageDomainBtn.get()).toBeInTheDocument();
    expect(ui.duplicationsDomainBtn.get()).toBeInTheDocument();
    expect(ui.sizeDomainBtn.get()).toBeInTheDocument();
    expect(ui.complexityDomainBtn.get()).toBeInTheDocument();
    expect(ui.issuesDomainBtn.get()).toBeInTheDocument();

    // Check one of the domains.
    await user.click(ui.maintainabilityDomainBtn.get());
    [
      'component_measures.metric.new_code_smells.name 10',
      'Added Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio on New Code 1.0%',
      'Maintainability Rating on New Code metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'component_measures.metric.code_smells.name 10',
      'Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio 1.0%',
      'Maintainability Rating metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'Effort to Reach Maintainability Rating A work_duration.x_minutes.1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
  });

  it('should render the default overview chart without sqale_index measure', async () => {
    const { ui } = getPageObject();
    modeHandler.setMode(Mode.Standard);

    measuresHandler.deleteComponentMeasure('foo:folderA/out.tsx', MetricKey.sqale_index);
    componentsHandler.measures['foo:folderA/out.tsx'] = omit(
      componentsHandler.measures['foo:folderA/out.tsx'],
      [MetricKey.sqale_index],
    );

    renderMeasuresApp();

    expect(await ui.seeDataAsListLink.find(undefined, { timeout: 10000 })).toBeInTheDocument();
    expect(ui.bubbleChart.byRole('link').getAll()).toHaveLength(8);
  });

  it('should correctly revert to old measures when analysis is missing', async () => {
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_issues,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_issues,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_rating,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_rating,
    );

    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    // Check one of the domains.
    await user.click(ui.maintainabilityDomainBtn.get());
    [
      'component_measures.leak_awaiting_analysis.name 10',
      'Added Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio on New Code 1.0%',
      'Maintainability Rating on New Code metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'component_measures.awaiting_analysis.name 10',
      'Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio 1.0%',
      'Maintainability Rating metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'Effort to Reach Maintainability Rating A work_duration.x_minutes.1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
  });

  it('should show new counts but not ratings if no rating measures', async () => {
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_rating,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_rating,
    );

    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    // Check one of the domains.
    await user.click(ui.maintainabilityDomainBtn.get());
    [
      'component_measures.metric.new_software_quality_maintainability_issues.name 5',
      'Added Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio on New Code 1.0%',
      'Maintainability Rating on New Code metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'component_measures.metric.software_quality_maintainability_issues.name 2',
      'Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio 1.0%',
      'Maintainability Rating metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'Effort to Reach Maintainability Rating A work_duration.x_minutes.1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
  });

  it('should show old measures and no flag message if no rating measures and legacy mode', async () => {
    modeHandler.setMode(Mode.Standard);
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_rating,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_rating,
    );

    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    // Check one of the domains.
    await user.click(ui.maintainabilityDomainBtn.get());
    [
      'component_measures.metric.new_code_smells.name 10',
      'Added Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio on New Code 1.0%',
      'Maintainability Rating on New Code metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'component_measures.metric.code_smells.name 10',
      'Technical Debt work_duration.x_minutes.1',
      'Technical Debt Ratio 1.0%',
      'Maintainability Rating metric.has_rating_X.E metric.sqale_rating.tooltip.E.0.0%',
      'Effort to Reach Maintainability Rating A work_duration.x_minutes.1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
    expect(screen.queryByText('overview.missing_project_dataTRK')).not.toBeInTheDocument();
  });

  it('should correctly render a list view', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=code_smells&view=list');

    expect(await ui.measuresTable.find()).toBeInTheDocument();
    expect(ui.measuresRows.getAll()).toHaveLength(8);
  });

  it('should correctly render a tree view', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=code_smells&view=tree');

    expect(await ui.measuresTable.find()).toBeInTheDocument();
    expect(ui.measuresRows.getAll()).toHaveLength(7);
  });

  it('should correctly render a rating treemap view', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=sqale_rating&view=treemap');

    await waitFor(() => {
      expect(ui.treeMap.byRole('link').getAll()).toHaveLength(7);
    });
    expect(ui.treeMapCell(/folderA .+ Maintainability Rating: C/).get()).toBeInTheDocument();
    expect(ui.treeMapCell(/test1\.js .+ Maintainability Rating: B/).get()).toBeInTheDocument();
    expect(ui.treeMapCell(/index\.tsx .+ Maintainability Rating: A/).get()).toBeInTheDocument();
  });

  it('should correctly render a percent treemap view', async () => {
    const { measures } = componentsHandler;

    measures['foo:folderA'][MetricKey.coverage] = {
      metric: MetricKey.coverage,
      value: '74.2',
    };
    measures['foo:test1.js'][MetricKey.coverage] = {
      metric: MetricKey.coverage,
      value: undefined,
    };
    measures['foo:index.tsx'][MetricKey.coverage] = {
      metric: MetricKey.coverage,
      value: '13.1',
    };

    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=coverage&view=treemap');

    await waitFor(() => {
      expect(ui.treeMap.byRole('link').getAll()).toHaveLength(7);
    });

    expect(ui.treeMapCell(/folderA .+ Coverage: 74.2%/).get()).toBeInTheDocument();
    expect(ui.treeMapCell(/test1\.js .+ Coverage: —/).get()).toBeInTheDocument();
    expect(ui.treeMapCell(/index\.tsx .+ Coverage: 13.1%/).get()).toBeInTheDocument();
  });

  it('should render correctly for an unknown metric', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=unknown');
    await ui.appLoaded();

    // Fall back to a known metric.
    expect((await screen.findAllByText('Releasability rating')).length).toBeGreaterThan(0);
  });

  it('should render issues measures when query by open_issues', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=open_issues');
    await ui.appLoaded();

    expect(screen.getAllByText('Issues')).toHaveLength(1);

    [
      'component_measures.metric.new_violations.name 1',
      'component_measures.metric.violations.name 1',
      'component_measures.metric.confirmed_issues.name 1',
      'component_measures.metric.accepted_issues.name 1',
      'component_measures.metric.new_accepted_issues.name 1',
      'component_measures.metric.false_positive_issues.name 1',
    ].forEach((measure) => {
      expect(ui.measureLink(measure).get()).toBeInTheDocument();
    });
  });

  it('should render correctly if there are no measures', async () => {
    componentsHandler.registerComponentMeasures({});
    measuresHandler.registerComponentMeasures({});
    const { ui } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    expect(ui.emptyText.get()).toBeInTheDocument();
  });

  it('should render correctly if on a pull request and viewing coverage', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=coverage&pullRequest=01');
    await ui.appLoaded();

    expect(await ui.detailsUnavailableText.find()).toBeInTheDocument();
  });

  it('should not render analysis missing if on a pull request and leak measure are available', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&pullRequest=01');
    await ui.appLoaded();

    expect(screen.queryByText('overview.missing_project_dataTRK')).not.toBeInTheDocument();
  });

  it('should render a warning message if the user does not have access to all components', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=code_smells', {
      component: mockComponent({
        key: 'foo',
        qualifier: ComponentQualifier.Portfolio,
        canBrowseAllChildProjects: false,
      }),
    });
    await ui.appLoaded();

    expect(ui.noAccessWarning.get()).toBeInTheDocument();
  });

  it('should correctly render the language distribution', async () => {
    renderMeasuresApp('component_measures?id=foo&metric=ncloc');

    expect(await screen.findByText('10short_number_suffix.k')).toBeInTheDocument();
    expect(screen.getByText('java')).toBeInTheDocument();
    expect(screen.getByText('5short_number_suffix.k')).toBeInTheDocument();
    expect(screen.getByText('javascript')).toBeInTheDocument();
    expect(screen.getByText('1short_number_suffix.k')).toBeInTheDocument();
    expect(screen.getByText('css')).toBeInTheDocument();
  });

  it('should only show the best values in list mode', async () => {
    const tree = componentsHandler.findComponentTree('foo');
    /* eslint-disable-next-line jest/no-conditional-in-test */
    if (!tree) {
      throw new Error('Could not find base tree');
    }
    const measures = measuresHandler.getComponentMeasures();

    /* eslint-disable-next-line testing-library/no-node-access */
    tree.children.push(
      ...times(100, (n) => ({
        component: mockComponent({
          key: `foo:file${n}`,
          name: `file${n}`,
          qualifier: ComponentQualifier.File,
        }),
        ancestors: [tree.component],
        children: [],
      })),
    );
    componentsHandler.registerComponentTree(tree);
    measuresHandler.registerComponentMeasures(
      times(100, (n) => `foo:file${n}`).reduce((acc, key) => {
        acc[key] = {
          [MetricKey.sqale_rating]: mockMeasure({
            metric: MetricKey.sqale_rating,
            value: '1.0',
            bestValue: true,
          }),
        };
        return acc;
      }, measures),
    );

    const { ui, user } = getPageObject();
    renderMeasuresApp('component_measures?id=foo&metric=sqale_rating&view=list');

    expect(await ui.notShowingAllComponentsTxt.find()).toBeInTheDocument();
    await user.click(ui.showAllBtn.get());
    expect(ui.notShowingAllComponentsTxt.query()).not.toBeInTheDocument();
  });

  it('should correctly render a link to the activity page', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp(
      'component_measures?id=foo&metric=new_software_quality_maintainability_issues',
    );
    await ui.appLoaded();

    expect(ui.goToActivityLink.query()).not.toBeInTheDocument();
    await user.click(
      ui
        .measureLink('component_measures.metric.software_quality_maintainability_issues.name 2')
        .get(),
    );
    expect(ui.goToActivityLink.get()).toHaveAttribute(
      'href',
      '/project/activity?id=foo&graph=custom&custom_metrics=software_quality_maintainability_issues',
    );
  });

  it('should not render View select options for application metrics', async () => {
    const { ui } = getPageObject();
    const app = mockComponent({ key: 'app', qualifier: ComponentQualifier.Application });
    const tree = {
      component: app,
      children: [],
      ancestors: [],
    };

    componentsHandler.registerComponentTree(tree, true);
    measuresHandler.setComponents(tree);
    renderMeasuresApp('component_measures?id=app&metric=new_code_smells', { component: app });
    await ui.appLoaded();

    expect(ui.viewSelect.query()).not.toBeInTheDocument();
  });

  it('should only render the project measure for an architecture metric, after Complexity', async () => {
    const { ui } = renderArchitectureMetric();
    await ui.appLoaded();

    expect(
      await screen.findByText('87.5%', { selector: '.it__measure-details-value' }),
    ).toBeInTheDocument();
    expect(ui.viewSelect.query()).not.toBeInTheDocument();
    expect(ui.measuresTable.query()).not.toBeInTheDocument();

    const buttonNames = byRole('button')
      .getAll()
      .map((button) => button.textContent);
    expect(buttonNames.indexOf('Size')).toBeLessThan(buttonNames.indexOf('Complexity'));
    expect(buttonNames.indexOf('Complexity')).toBeLessThan(buttonNames.indexOf('Architecture'));

    expect(
      byRole('link', { name: /^architecture_/ })
        .getAll()
        .map((link) => link.textContent),
    ).toEqual([
      expect.stringMatching(new RegExp(`^${MetricKey.architecture_coverage}`)),
      expect.stringMatching(new RegExp(`^${MetricKey.architecture_issues}`)),
      expect.stringMatching(new RegExp(`^${MetricKey.architecture_deviation_density}`)),
    ]);
  });

  function renderArchitectureMetric() {
    // Declared out of display order, so the sidebar has to sort them
    const architectureMeasures = [
      { metric: MetricKey.architecture_deviation_density, value: '25.0' },
      { metric: MetricKey.architecture_issues, value: '2' },
      { metric: MetricKey.architecture_coverage, value: '87.5' },
    ];
    const measures = measuresHandler.getComponentMeasures();
    for (const { metric, value } of architectureMeasures) {
      measures.foo[metric] = mockMeasure({ metric, value });
    }
    measuresHandler.registerComponentMeasures(measures);
    renderAppWithComponentContext(
      'component_measures?id=foo',
      routes,
      {
        navigateTo: `component_measures?id=foo&metric=architecture_coverage`,
        featureList: [Feature.BranchSupport],
        metrics: {
          ...DEFAULT_METRICS,
          ...Object.fromEntries(
            architectureMeasures.map(({ metric }) => [
              metric,
              mockMetric({ key: metric, domain: 'Architecture' }),
            ]),
          ),
        },
      },
      { component: mockComponent({ key: 'foo' }) },
    );
    return getPageObject();
  }
});

describe('navigation', () => {
  it('should be able to drilldown through the file structure', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    // Drilldown to the file level.
    await user.click(ui.maintainabilityDomainBtn.get());

    await user.click(
      ui
        .measureLink('component_measures.metric.software_quality_maintainability_issues.name 2')
        .get(),
    );

    expect(ui.measuresRow('folderA').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    expect(ui.measuresRow('test1.js').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    await user.click(ui.fileLink('folderA').get());

    expect(ui.measuresRow('out.tsx').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    expect(ui.measuresRow('in.tsx').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    await user.click(ui.fileLink('out.tsx').get());
    expect((await ui.sourceCode.findAll()).length).toBeGreaterThan(0);

    // Go back using the breadcrumbs.
    await user.click(ui.breadcrumbLink('folderA').get());
    expect(ui.measuresRow('out.tsx').get()).toBeInTheDocument();
    expect(ui.measuresRow('in.tsx').get()).toBeInTheDocument();
  });

  it('should be able to drilldown thanks to a files list', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    await user.click(ui.maintainabilityDomainBtn.get());
    await user.click(
      ui
        .measureLink('component_measures.metric.software_quality_maintainability_issues.name 2')
        .get(),
    );

    // Click list option in view select
    await user.click(ui.viewSelect.get());
    await user.click(ui.selectOptions('component_measures.tab.list').get());

    expect(
      await ui.measuresRow('out.tsx').byRole('cell', { name: '2' }).find(),
    ).toBeInTheDocument();

    expect(ui.measuresRow('test1.js').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    await user.click(ui.fileLink('out.tsx').get());
    expect((await ui.sourceCode.findAll()).length).toBeGreaterThan(0);
  });

  it('should be able to drilldown thanks to a tree map', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    await user.click(ui.maintainabilityDomainBtn.get());
    await user.click(
      ui
        .measureLink(
          'Maintainability Rating metric.has_rating_X.D metric.software_quality_maintainability_rating.tooltip.D.0.0%',
        )
        .get(),
    );

    // Click treemap option in view select
    await user.click(ui.viewSelect.get());
    await user.click(ui.selectOptions('component_measures.tab.treemap').get());

    expect(await ui.treeMapCell(/folderA/).find()).toBeInTheDocument();
    expect(ui.treeMapCell(/test1\.js/).get()).toBeInTheDocument();

    await user.click(ui.treeMapCell(/folderA/).get());

    expect(ui.treeMapCell(/out\.tsx/).get()).toBeInTheDocument();
    expect(ui.treeMapCell(/in\.tsx/).get()).toBeInTheDocument();

    await user.click(ui.treeMapCell(/out.tsx/).get());
    expect((await ui.sourceCode.findAll()).length).toBeGreaterThan(0);
  });

  it('should be able to drilldown using the keyboard', async () => {
    const { ui, user } = getPageObject();
    renderMeasuresApp();
    await ui.appLoaded();

    // Drilldown to the file level.
    await user.click(ui.maintainabilityDomainBtn.get());
    await user.click(
      ui
        .measureLink('component_measures.metric.software_quality_maintainability_issues.name 2')
        .get(),
    );

    await ui.arrowDown(); // Select the 1st element ("folderA")
    await ui.arrowRight(); // Open "folderA"

    expect(ui.measuresRow('out.tsx').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    expect(ui.measuresRow('in.tsx').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    // Move back to project
    await ui.arrowLeft(); // Close "folderA"

    expect(ui.measuresRow('folderA').byRole('cell', { name: '2' }).get()).toBeInTheDocument();

    await ui.arrowDown(); // Select the 1st element ("folderA")
    await ui.arrowRight(); // Open "folderA"

    await ui.arrowDown(); // Select the 1st element ("out.tsx")
    await ui.arrowRight(); // Open "out.tsx"

    expect((await ui.sourceCode.findAll()).length).toBeGreaterThan(0);
    expect(screen.getAllByText('out.tsx').length).toBeGreaterThan(0);
  });

  it('should properly update the breadcrumbs when you click parent breadcrumb in a sub-portfolio', async () => {
    const rootPortfolio = mockComponent({
      key: 'root-portfolio',
      name: 'Root Portfolio',
      qualifier: ComponentQualifier.Portfolio,
    });

    const childPortfolio = mockComponent({
      key: 'child-portfolio',
      name: 'Child Portfolio',
      qualifier: ComponentQualifier.Portfolio,
    });

    const tree = {
      component: rootPortfolio,
      ancestors: [],
      children: [
        {
          component: childPortfolio,
          ancestors: [rootPortfolio],
          children: [],
        },
      ],
    };

    componentsHandler.registerComponentTree(tree, false);
    measuresHandler.setComponents(tree);
    // Explicitly register measures for breadcrumb components
    measuresHandler.registerComponentMeasures({
      'root-portfolio': {
        [MetricKey.sqale_rating]: mockMeasure({ metric: MetricKey.sqale_rating, value: '1.0' }),
      },
      'child-portfolio': {
        [MetricKey.sqale_rating]: mockMeasure({ metric: MetricKey.sqale_rating, value: '2.0' }),
      },
    });

    const { ui, user } = getPageObject();

    renderMeasuresApp(
      'component_measures?id=root-portfolio&metric=sqale_rating&selected=child-portfolio',
      {
        component: rootPortfolio,
      },
    );

    await ui.appLoaded();

    await ui.breadcrumbLink('Child Portfolio').find();

    expect(ui.measuresRow('Child Portfolio').query()).not.toBeInTheDocument();

    await user.click(await ui.breadcrumbLink('Root Portfolio').find());

    expect(ui.measuresRow('Child Portfolio').get()).toBeInTheDocument();
  });
});

describe('redirects', () => {
  it('should redirect old history route', () => {
    renderMeasuresApp('component_measures/metric/bugs/history?id=foo');
    expect(
      screen.getByText('/project/activity?id=foo&graph=custom&custom_metrics=bugs'),
    ).toBeInTheDocument();
  });

  it('should redirect old metric route', async () => {
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_issues,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_issues,
    );

    const { ui } = getPageObject();
    renderMeasuresApp('component_measures/metric/bugs?id=foo');
    await ui.appLoaded();
    expect(ui.measureLink('component_measures.awaiting_analysis.name 0').get()).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('should redirect old metric route for software qualities', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures/metric/security_issues?id=foo');
    await ui.appLoaded();
    expect(
      ui.measureLink('component_measures.metric.software_quality_security_issues.name 1').get(),
    ).toHaveAttribute('aria-current', 'true');
  });

  it('should redirect old domain route', async () => {
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.software_quality_maintainability_issues,
    );
    measuresHandler.deleteComponentMeasure(
      'foo',
      MetricKey.new_software_quality_maintainability_issues,
    );

    const { ui } = getPageObject();
    renderMeasuresApp('component_measures/domain/bugs?id=foo');
    await ui.appLoaded();
    expect(ui.reliabilityDomainBtn.get()).toHaveAttribute('aria-expanded', 'true');
  });

  it('should redirect old domain route for software qualities', async () => {
    const { ui } = getPageObject();
    renderMeasuresApp('component_measures/domain/reliability_issues?id=foo');
    await ui.appLoaded();
    expect(ui.reliabilityDomainBtn.get()).toHaveAttribute('aria-expanded', 'true');
  });
});

it('should allow to load more components', async () => {
  const tree = componentsHandler.findComponentTree('foo');
  /* eslint-disable-next-line jest/no-conditional-in-test */
  if (!tree) {
    throw new Error('Could not find base tree');
  }

  /* eslint-disable-next-line testing-library/no-node-access */
  tree.children.push(
    ...times(1000, (n) => ({
      component: mockComponent({
        key: `foo:file${n}`,
        name: `file${n}`,
        qualifier: ComponentQualifier.File,
      }),
      ancestors: [tree.component],
      children: [],
    })),
  );
  componentsHandler.registerComponentTree(tree);

  const { ui, user } = getPageObject();
  renderMeasuresApp('component_measures?id=foo&metric=code_smells&view=list');
  await user.click(await ui.showAllBtn.find());

  expect(ui.showingOutOfTxt('500', '1,008').get()).toBeInTheDocument();
  await ui.clickLoadMore();
  expect(ui.showingOutOfTxt('1,000', '1,008').get()).toBeInTheDocument();
});

function getPageObject() {
  const user = userEvent.setup();

  const selectors = {
    // Overview
    seeDataAsListLink: byRole('link', { name: 'component_measures.overview.see_data_as_list' }),
    bubbleChart: byTestId('bubble-chart'),
    newCodePeriodTxt: byText('component_measures.leak_legend.new_code'),

    // Navigation
    overviewDomainLink: byRole('link', {
      name: 'component_measures.overview.project_overview.subnavigation',
    }),
    releasabilityDomainBtn: byRole('button', {
      name: 'Releasability',
    }),
    reliabilityDomainBtn: byRole('button', {
      name: 'Reliability',
    }),
    securityDomainBtn: byRole('button', {
      name: 'Security',
    }),
    securityReviewDomainBtn: byRole('button', {
      name: 'SecurityReview deprecated',
    }),
    maintainabilityDomainBtn: byRole('button', {
      name: 'Maintainability',
    }),
    coverageDomainBtn: byRole('button', {
      name: 'Coverage',
    }),
    duplicationsDomainBtn: byRole('button', {
      name: 'Duplications',
    }),
    sizeDomainBtn: byRole('button', {
      name: 'Size',
    }),
    complexityDomainBtn: byRole('button', {
      name: 'Complexity',
    }),
    issuesDomainBtn: byRole('button', {
      name: 'Issues',
    }),
    measureLink: (name: string) => byRole('link', { name }),

    // Measure content
    measuresTable: byRole('table'),
    measuresRows: byRole('row'),
    measuresRow: (name: string) => byRole('row', { name: new RegExp(name) }),
    treeMap: byTestId('treemap'),
    treeMapCells: byRole('link'),
    treeMapCell: (name: string | RegExp) => byRole('link', { name }),
    fileLink: (name: string) => byRole('link', { name }),
    sourceCode: byText('function Test() {}'),
    notShowingAllComponentsTxt: byText(/component_measures.hidden_best_score_metrics/),

    // Misc
    loading: byText('loading'),
    // File breadcrumbs (not the PageHeader's!)
    breadcrumbLink: (name: string) =>
      byRole('navigation', { name: 'breadcrumbs' }).byRole('link', { name }),
    viewSelect: byLabelText('component_measures.view_as'),
    emptyText: byText('component_measures.empty'),
    detailsUnavailableText: byText('component_measures.details_are_not_available'),
    noAccessWarning: byText('component_measures.not_all_measures_are_shown'),
    showingOutOfTxt: (x: string, y: string) => byText(`x_of_y_shown.${x}.${y}`),
    showAllBtn: byRole('button', {
      name: 'component_measures.hidden_best_score_metrics_show_label',
    }),
    goToActivityLink: byRole('link', { name: 'component_measures.see_metric_history' }),
    selectOptions: (name: string) => byRole('option', { name }),
  };

  const ui = {
    ...selectors,

    async appLoaded() {
      await waitFor(() => {
        expect(selectors.loading.query()).not.toBeInTheDocument();
      });
    },
    async arrowDown() {
      await user.keyboard('[ArrowDown]');
    },
    async arrowRight() {
      await user.keyboard('[ArrowRight]');
    },
    async arrowLeft() {
      await user.keyboard('[ArrowLeft]');
    },
    async clickLoadMore() {
      await user.click(screen.getByRole('button', { name: 'show_more' }));
    },
  };

  return {
    ui,
    user,
  };
}

function renderMeasuresApp(navigateTo?: string, componentContext?: Partial<ComponentContextShape>) {
  return renderAppWithComponentContext(
    'component_measures?id=foo',
    routes,
    { navigateTo, featureList: [Feature.BranchSupport] },
    { component: mockComponent({ key: 'foo' }), ...componentContext },
  );
}
