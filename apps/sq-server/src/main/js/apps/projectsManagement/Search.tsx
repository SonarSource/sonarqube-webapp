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

import { getIntl } from '~sq-server-commons/helpers/l10nBundle';
import { Button, ButtonVariety, Spinner, ToggleTip, Tooltip } from '@sonarsource/echoes-react';
import { sortBy } from 'lodash';
import { PureComponent } from 'react';
import { FormattedMessage } from 'react-intl';
import { OptionProps, SingleValueProps, components } from 'react-select';
import { Checkbox, DatePicker, InputSelect } from '~design-system';
import { DebouncedSearchInput } from '~shared/components/DebouncedSearchInput';
import { Visibility } from '~shared/types/component';
import { Project } from '~sq-server-commons/api/project-management';
import withAppStateContext from '~sq-server-commons/context/app-state/withAppStateContext';

import { LabelValueSelectOption } from '~sq-server-commons/helpers/search';
import { AppState } from '~sq-server-commons/types/appstate';
import BulkApplyTemplateModal from './BulkApplyTemplateModal';
import DeleteModal from './DeleteModal';

export interface Props {
  analyzedBefore: Date | undefined;
  appState: AppState;
  onAllDeselected: () => void;
  onAllSelected: () => void;
  onDateChanged: (analyzedBefore: Date | undefined) => void;
  onDeleteProjects: () => void;
  onProvisionedChanged: (provisioned: boolean) => void;
  onQualifierChanged: (qualifier: string) => void;
  onSearch: (query: string) => void;
  onVisibilityChanged: (qualifier: string) => void;
  projects: Project[];
  provisioned: boolean;
  qualifiers: string;
  query: string;
  ready: boolean;
  selection: any[];
  total: number;
  visibility?: Visibility;
}

interface State {
  bulkApplyTemplateModal: boolean;
  deleteModal: boolean;
}

const QUALIFIERS_ORDER = ['TRK', 'VW', 'APP'];

class Search extends PureComponent<Props, State> {
  state: State = { bulkApplyTemplateModal: false, deleteModal: false };

  getQualifierOptions = () => {
    const options = this.props.appState.qualifiers.map((q) => ({
      label: getIntl().formatMessage({ id: ['qualifiers', q].join('.') }),
      value: q,
    }));
    return sortBy(options, (option) => QUALIFIERS_ORDER.indexOf(option.value));
  };

  onCheck = (checked: boolean) => {
    if (checked) {
      this.props.onAllSelected();
    } else {
      this.props.onAllDeselected();
    }
  };

  handleDeleteClick = () => {
    this.setState({ deleteModal: true });
  };

  closeDeleteModal = () => {
    this.setState({ deleteModal: false });
  };

  handleDeleteConfirm = () => {
    this.closeDeleteModal();
    this.props.onDeleteProjects();
  };

  handleBulkApplyTemplateClick = () => {
    this.setState({ bulkApplyTemplateModal: true });
  };

  closeBulkApplyTemplateModal = () => {
    this.setState({ bulkApplyTemplateModal: false });
  };

  handleQualifierChange = ({ value }: LabelValueSelectOption) => {
    this.props.onQualifierChanged(value);
  };

  handleVisibilityChange = ({ value }: LabelValueSelectOption) => {
    this.props.onVisibilityChanged(value);
  };

  optionRenderer = (props: OptionProps<LabelValueSelectOption, false>) => {
    // For tests and a11y
    props.innerProps.role = 'option';
    props.innerProps['aria-selected'] = props.isSelected;

    return (
      <components.Option {...props}>{this.renderQualifierOption(props.data)}</components.Option>
    );
  };

  singleValueRenderer = (props: SingleValueProps<LabelValueSelectOption, false>) => (
    <components.SingleValue {...props}>
      {this.renderQualifierOption(props.data)}
    </components.SingleValue>
  );

  renderCheckbox = () => {
    const isAllChecked =
      this.props.projects.length > 0 && this.props.selection.length === this.props.projects.length;
    const thirdState =
      this.props.projects.length > 0 &&
      this.props.selection.length > 0 &&
      this.props.selection.length < this.props.projects.length;
    const checked = isAllChecked || thirdState;
    return (
      <Checkbox
        checked={checked}
        className="it__projects-selection"
        id="projects-selection"
        onCheck={this.onCheck}
        thirdState={thirdState}
        title={
          checked
            ? getIntl().formatMessage({ id: 'uncheck_all' })
            : getIntl().formatMessage({ id: 'check_all' })
        }
      />
    );
  };

  renderQualifierOption = (option: LabelValueSelectOption) => <div>{option.label}</div>;

  renderQualifierFilter = () => {
    const options = this.getQualifierOptions();
    if (options.length < 2) {
      return undefined;
    }
    return (
      <InputSelect
        aria-label={getIntl().formatMessage({ id: 'projects_management.filter_by_component' })}
        className="it__project-qualifier-select"
        components={{
          Option: this.optionRenderer,
          SingleValue: this.singleValueRenderer,
        }}
        isDisabled={!this.props.ready}
        isSearchable={false}
        name="projects-qualifier"
        onChange={this.handleQualifierChange}
        options={this.getQualifierOptions()}
        value={options.find((option) => option.value === this.props.qualifiers)}
      />
    );
  };

  renderVisibilityFilter = () => {
    const options = [
      { value: 'all', label: getIntl().formatMessage({ id: 'visibility.both' }) },
      { value: Visibility.Public, label: getIntl().formatMessage({ id: 'visibility.public' }) },
      { value: Visibility.Private, label: getIntl().formatMessage({ id: 'visibility.private' }) },
    ];
    return (
      <InputSelect
        aria-label={getIntl().formatMessage({ id: 'projects_management.filter_by_visibility' })}
        isDisabled={!this.props.ready}
        isSearchable={false}
        name="projects-visibility"
        onChange={this.handleVisibilityChange}
        options={options}
        value={options.find((option) => option.value === (this.props.visibility || 'all'))}
      />
    );
  };

  renderTypeFilter = () => {
    if (this.props.qualifiers !== 'TRK') {
      return undefined;
    }

    return (
      <div className="sw:flex sw:items-center">
        <Checkbox
          checked={this.props.provisioned}
          id="projects-provisioned"
          onCheck={this.props.onProvisionedChanged}
        >
          <span className="sw:ml-1">
            <FormattedMessage id="provisioning.only_provisioned" />
          </span>

          <ToggleTip
            className="sw:ml-2"
            description={<FormattedMessage id="provisioning.only_provisioned.tooltip" />}
          />
        </Checkbox>
      </div>
    );
  };

  renderDateFilter = () => {
    return (
      <DatePicker
        alignRight
        clearButtonLabel={getIntl().formatMessage({ id: 'clear' })}
        name="analyzed-before"
        onChange={this.props.onDateChanged}
        placeholder={getIntl().formatMessage({ id: 'last_analysis_before' })}
        showClearButton
        size="auto"
        value={this.props.analyzedBefore}
      />
    );
  };

  render() {
    const intl = getIntl();

    return (
      <div className="sw:mb-4">
        <div className="sw:flex sw:justify-start sw:items-center sw:flex-wrap sw:gap-2">
          <Spinner className="sw:ml-2" isLoading={!this.props.ready}>
            {this.renderCheckbox()}
          </Spinner>
          {this.renderQualifierFilter()}
          {this.renderDateFilter()}
          {this.renderVisibilityFilter()}
          {this.renderTypeFilter()}
          <div className="sw:flex-grow">
            <DebouncedSearchInput
              minLength={3}
              onChange={this.props.onSearch}
              placeholderLabel={intl.formatMessage({ id: 'search.search_by_name_or_key' })}
              value={this.props.query}
              width="full"
            />
          </div>
          <div>
            <Button
              className="it__bulk-apply-permission-template"
              isDisabled={this.props.selection.length === 0}
              onClick={this.handleBulkApplyTemplateClick}
            >
              <FormattedMessage id="permission_templates.bulk_apply_permission_template" />
            </Button>
            {this.props.qualifiers === 'TRK' && (
              <Tooltip
                content={
                  this.props.selection.length === 0
                    ? getIntl().formatMessage({ id: 'permission_templates.select_to_delete' })
                    : getIntl().formatMessage({ id: 'permission_templates.delete_selected' })
                }
              >
                <Button
                  className="sw:ml-2"
                  isDisabled={this.props.selection.length === 0}
                  onClick={this.handleDeleteClick}
                  variety={ButtonVariety.Danger}
                >
                  <FormattedMessage id="delete" />
                </Button>
              </Tooltip>
            )}
          </div>
        </div>
        {this.state.bulkApplyTemplateModal && (
          <BulkApplyTemplateModal
            analyzedBefore={this.props.analyzedBefore}
            onClose={this.closeBulkApplyTemplateModal}
            provisioned={this.props.provisioned}
            qualifier={this.props.qualifiers}
            query={this.props.query}
            selection={this.props.selection}
            total={this.props.total}
          />
        )}
        {this.state.deleteModal && (
          <DeleteModal
            analyzedBefore={this.props.analyzedBefore}
            onClose={this.closeDeleteModal}
            onConfirm={this.handleDeleteConfirm}
            provisioned={this.props.provisioned}
            qualifier={this.props.qualifiers}
            query={this.props.query}
            selection={this.props.selection}
            total={this.props.total}
          />
        )}
      </div>
    );
  }
}

export default withAppStateContext(Search);
