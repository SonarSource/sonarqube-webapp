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

import { ComponentProps } from 'react';
import { renderWithContext } from '~shared/helpers/test-utils';
import { byRole, byText } from '~shared/helpers/testSelector';
import { ComponentQualifier } from '~shared/types/component';
import { CategoryId } from '../../types';
import { ProjectsToolbar } from '../ProjectsToolbar';

jest.mock('~shared/api/languages', () => ({
  getLanguages: jest.fn().mockResolvedValue([{ key: 'js', name: 'JavaScript' }]),
}));

const ui = {
  filtersButton: byRole('button', { name: /projects\.filters\.title/ }),
  category: (label: string) => byRole('option', { name: new RegExp(`^${label}\\b`) }),
  checkbox: (name: string | RegExp) => byRole('checkbox', { name }),
  clearButton: byRole('button', { name: 'filter.dropdown.clear' }),
  clearAllButton: byRole('button', { name: 'toolbar.clear-all' }),
  dismissTag: (name: RegExp) => byRole('button', { name }),
};

it('should list the overall code categories', async () => {
  const { user } = renderProjectsFilters();

  await user.click(ui.filtersButton.get());

  expect(ui.category('projects\\.facets\\.quality_gate').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Security').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Reliability').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Maintainability').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.SecurityReview').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Coverage').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Duplications').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Size').get()).toBeInTheDocument();
  expect(ui.category('projects\\.facets\\.languages').get()).toBeInTheDocument();
  expect(ui.category('projects\\.facets\\.tags').get()).toBeInTheDocument();

  expect(ui.category('metric_domain\\.DependencyRisks').query()).not.toBeInTheDocument();
  expect(ui.category('projects\\.facets\\.qualifier').query()).not.toBeInTheDocument();
  expect(ui.category('projects\\.facets\\.new_ncloc').query()).not.toBeInTheDocument();
});

it('should show the new code and optional categories', async () => {
  const { user } = renderProjectsFilters({
    view: 'leak',
    showQualifier: true,
    showScaRating: true,
  });

  await user.click(ui.filtersButton.get());

  expect(ui.category('projects\\.facets\\.new_ncloc').get()).toBeInTheDocument();
  expect(ui.category('metric_domain\\.Size').query()).not.toBeInTheDocument();
  expect(ui.category('metric_domain\\.DependencyRisks').get()).toBeInTheDocument();
  expect(ui.category('projects\\.facets\\.qualifier').get()).toBeInTheDocument();
});

it('should allow selecting multiple ratings', async () => {
  const onFilterChange = jest.fn();
  const { user } = renderProjectsFilters({
    facets: { [CategoryId.Reliability]: { '1': 4, '2': 0, '3': 2 } },
    onFilterChange,
    query: { [CategoryId.Reliability]: ['1'] },
  });

  await user.click(ui.filtersButton.get());
  await user.click(ui.category('metric_domain\\.Reliability').get());

  expect(ui.checkbox(/rating_option\.reliability\.1/).get()).toBeChecked();
  // Values without any project can still be selected
  expect(ui.checkbox(/rating_option\.reliability\.2/).get()).toBeEnabled();

  await user.click(ui.checkbox(/rating_option\.reliability\.3/).get());

  expect(onFilterChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ [CategoryId.Reliability]: ['1', '3'], [CategoryId.Gate]: [] }),
  );
});

it('should allow selecting a single qualifier', async () => {
  const onFilterChange = jest.fn();
  const { user } = renderProjectsFilters({
    facets: { [CategoryId.Qualifier]: { TRK: 4, APP: 2 } },
    onFilterChange,
    query: { [CategoryId.Qualifier]: [ComponentQualifier.Project] },
    showQualifier: true,
  });

  await user.click(ui.filtersButton.get());
  await user.click(ui.category('projects\\.facets\\.qualifier').get());

  expect(byRole('radio', { name: /qualifier\.TRK/ }).get()).toBeChecked();

  await user.click(byRole('radio', { name: /qualifier\.APP/ }).get());

  expect(onFilterChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ [CategoryId.Qualifier]: [ComponentQualifier.Application] }),
  );
});

it('should use disjoint ranges for coverage', async () => {
  const onFilterChange = jest.fn();
  const { user } = renderProjectsFilters({
    facets: { [CategoryId.Coverage]: { '70.0-80.0': 3, '*-30.0': 1, NO_DATA: 2 } },
    onFilterChange,
  });

  await user.click(ui.filtersButton.get());
  await user.click(ui.category('metric_domain\\.Coverage').get());

  expect(ui.checkbox(/range\.at_least_x\.80%/).get()).toBeInTheDocument();
  expect(ui.checkbox(/range\.less_than_x\.30%/).get()).toBeInTheDocument();
  expect(byText('projects.filters.no_data').get()).toBeInTheDocument();

  await user.click(ui.checkbox(/range\.between_x_y\.70%\.80%/).get());
  await user.click(ui.checkbox(/no_data/).get());

  expect(onFilterChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ [CategoryId.Coverage]: ['70.0-80.0', 'NO_DATA'] }),
  );
});

it('should list languages and tags from the facets', async () => {
  const { user } = renderProjectsFilters({
    facets: { [CategoryId.Languages]: { js: 2 }, [CategoryId.Tags]: { backend: 1 } },
    query: { [CategoryId.Tags]: ['legacy'] },
  });

  await user.click(ui.filtersButton.get());
  await user.click(ui.category('projects\\.facets\\.languages').get());
  expect(await ui.checkbox(/JavaScript/).find()).toBeInTheDocument();

  await user.click(ui.category('projects\\.facets\\.tags').get());
  expect(ui.checkbox(/backend/).get()).toBeInTheDocument();
  // Selected values stay listed even when absent from the facet
  expect(ui.checkbox(/legacy/).get()).toBeChecked();
});

it('should show the number of selected filters and allow to clear them', async () => {
  const onReset = jest.fn();
  const { user } = renderProjectsFilters({
    onReset,
    query: { [CategoryId.Reliability]: ['1', '2'], [CategoryId.Tags]: ['backend'] },
  });

  expect(ui.filtersButton.get()).toHaveAccessibleName(/3/);

  await user.click(ui.filtersButton.get());
  await user.click(ui.clearButton.get());

  expect(onReset).toHaveBeenCalled();
});

it('should display the active filters as tags', async () => {
  renderProjectsFilters({
    isLoading: true,
    query: {
      [CategoryId.Coverage]: ['*-30.0'],
      [CategoryId.Languages]: ['js'],
      [CategoryId.Reliability]: ['1'],
    },
  });

  // Labels are available even while the facets are loading
  expect(
    byText('metric_domain.Coverage: projects.filters.range.less_than_x.30%').get(),
  ).toBeInTheDocument();
  expect(
    byText('metric_domain.Reliability: projects.facets.rating_option.reliability.1').get(),
  ).toBeInTheDocument();
  expect(await byText('projects.facets.languages: JavaScript').find()).toBeInTheDocument();
});

it('should remove a single value when dismissing its tag', async () => {
  const onFilterChange = jest.fn();
  const { user } = renderProjectsFilters({
    onFilterChange,
    query: { [CategoryId.Tags]: ['backend', 'legacy'] },
  });

  await user.click(ui.dismissTag(/backend/).get());

  expect(onFilterChange).toHaveBeenCalledWith({ [CategoryId.Tags]: ['legacy'] });
});

it('should clear all filters from the tags row', async () => {
  const onReset = jest.fn();
  const { user } = renderProjectsFilters({
    onReset,
    query: { [CategoryId.Tags]: ['backend'] },
  });

  await user.click(ui.clearAllButton.get());

  expect(onReset).toHaveBeenCalled();
});

it('should display the search, perspective and sort controls', async () => {
  const { user } = renderProjectsFilters({ search: 'foo' });

  expect(byRole('searchbox', { name: /search\.search_for_projects/ }).get()).toHaveValue('foo');
  expect(byRole('radio', { name: 'projects.view.overall' }).get()).toBeChecked();

  await user.click(byRole('combobox', { name: 'projects.sort_by' }).get());
  expect(byRole('option', { name: /projects\.sorting\.analysis_date$/ }).get()).toBeInTheDocument();
  expect(
    byRole('option', { name: /projects\.sorting\.new_reliability$/ }).query(),
  ).not.toBeInTheDocument();
});

it('should list the new code sort options in the new code view', async () => {
  const { user } = renderProjectsFilters({ view: 'leak' });

  await user.click(byRole('combobox', { name: 'projects.sort_by' }).get());

  expect(
    byRole('option', { name: /projects\.sorting\.new_reliability$/ }).get(),
  ).toBeInTheDocument();
});

it('should display the total and the actions', () => {
  renderProjectsFilters({ actions: <button type="button">create</button>, total: 12 });

  expect(byText(/projects\.total_x/).getAll()).not.toHaveLength(0);
  expect(byRole('button', { name: 'create' }).get()).toBeInTheDocument();
});

it('should not display the total while unknown', () => {
  renderProjectsFilters();

  expect(byText(/projects\.total_x/).query()).not.toBeInTheDocument();
});

function renderProjectsFilters(overrides: Partial<ComponentProps<typeof ProjectsToolbar>> = {}) {
  return renderWithContext(
    <ProjectsToolbar
      defaultSort="name"
      facets={{}}
      onFilterChange={jest.fn()}
      onPerspectiveChange={jest.fn()}
      onReset={jest.fn()}
      onSearchChange={jest.fn()}
      onSortChange={jest.fn()}
      query={{}}
      sort="name"
      view="overall"
      {...overrides}
    />,
  );
}
