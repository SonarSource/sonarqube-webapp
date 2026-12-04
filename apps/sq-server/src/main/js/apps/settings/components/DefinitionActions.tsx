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
import { Button, ButtonGroup, ButtonVariety, Text } from '@sonarsource/echoes-react';
import * as React from 'react';
import { Modal } from '~design-system';
import { ExtendedSettingDefinition } from '~shared/types/settings';
import { translateWithParameters } from '~sq-server-commons/helpers/l10n';
import { Setting } from '~sq-server-commons/types/settings';
import { getDefaultValue, getPropertyName, isEmptyValue } from '../utils';

import { FormattedMessage } from 'react-intl';

type Props = {
  changedValue?: string | string[] | boolean;
  definition: ExtendedSettingDefinition;
  hasError: boolean;
  hasValueChanged: boolean;
  isDefault: boolean;
  isEditing: boolean;
  onCancel: () => void;
  onReset: () => void;
  onSave: () => void;
  setting: Setting;
  isSaving: boolean;
  isResetting: boolean;
};

type State = { reseting: boolean };

const MODAL_FORM_ID = 'SETTINGS.RESET_CONFIRM.FORM';

export default class DefinitionActions extends React.PureComponent<Props, State> {
  state: State = { reseting: false };

  handleClose = () => {
    this.setState({ reseting: false });
  };

  handleReset = () => {
    this.setState({ reseting: true });
  };

  handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    this.props.onReset();
    this.handleClose();
  };

  renderModal() {
    const header = getIntl().formatMessage({ id: 'settings.reset_confirm.title' });
    return (
      <Modal
        body={
          <form id={MODAL_FORM_ID} onSubmit={this.handleSubmit}>
            <p>
              <FormattedMessage id="settings.reset_confirm.description" />
            </p>
          </form>
        }
        headerTitle={header}
        onClose={this.handleClose}
        primaryButton={
          <Button form={MODAL_FORM_ID} type="submit" variety={ButtonVariety.Danger}>
            <FormattedMessage id="reset_verb" />
          </Button>
        }
        secondaryButtonLabel={getIntl().formatMessage({ id: 'cancel' })}
      />
    );
  }

  render() {
    const { definition, setting, changedValue, isDefault, isEditing, hasValueChanged, hasError } =
      this.props;
    const hasBeenChangedToEmptyValue =
      changedValue !== undefined && isEmptyValue(setting.definition, changedValue);
    const showReset = hasBeenChangedToEmptyValue || (!isDefault && setting.hasValue);
    const showCancel = hasValueChanged || isEditing;
    const propertyName = getPropertyName(definition);
    const saveButtonLabel = `${getIntl().formatMessage({ id: 'save' })} ${propertyName}`;
    const cancelButtonLabel = `${getIntl().formatMessage({ id: 'cancel' })} ${propertyName}`;

    return (
      <div>
        <ButtonGroup className="sw:mr-3">
          {hasValueChanged && (
            <Button
              ariaLabel={saveButtonLabel}
              isDisabled={hasError || this.props.isSaving}
              isLoading={this.props.isSaving}
              onClick={this.props.onSave}
              variety={ButtonVariety.Primary}
            >
              <FormattedMessage id="save" />
            </Button>
          )}

          {showReset && (
            <Button
              ariaLabel={translateWithParameters(
                'settings.definition.reset',
                getPropertyName(setting.definition),
              )}
              isDisabled={this.props.isResetting}
              isLoading={this.props.isResetting}
              onClick={this.handleReset}
            >
              <FormattedMessage id="reset_verb" />
            </Button>
          )}

          {showCancel && (
            <Button ariaLabel={cancelButtonLabel} onClick={this.props.onCancel}>
              <FormattedMessage id="cancel" />
            </Button>
          )}
        </ButtonGroup>
        {showReset && (
          <Text isSubtle>
            <FormattedMessage id="default" />
            {': '}
            {getDefaultValue(setting)}
          </Text>
        )}
        {this.state.reseting && this.renderModal()}
      </div>
    );
  }
}
