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
import { Button, ButtonVariety, Spinner, IconCheck } from '@sonarsource/echoes-react';
import * as React from 'react';
import { Checkbox, Link } from '~design-system';
import { installPlugin, uninstallPlugin, updatePlugin } from '~sq-server-commons/api/plugins';
import Tooltip from '~sq-server-commons/components/controls/Tooltip';

import { Plugin, isAvailablePlugin, isInstalledPlugin } from '~sq-server-commons/types/plugins';
import PluginUpdateButton from './PluginUpdateButton';
import { FormattedMessage } from 'react-intl';

interface Props {
  plugin: Plugin;
  refreshPending: () => void;
}

interface State {
  acceptTerms: boolean;
  loading: boolean;
}

export default class PluginActions extends React.PureComponent<Props, State> {
  mounted = false;
  state: State = { acceptTerms: false, loading: false };

  componentDidMount() {
    this.mounted = true;
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  doPluginAction = (apiAction: (data: { key: string }) => Promise<void | Response>) => {
    this.setState({ loading: true });
    apiAction({ key: this.props.plugin.key }).then(
      () => {
        this.props.refreshPending();
        if (this.mounted) {
          this.setState({ loading: false });
        }
      },
      () => {
        if (this.mounted) {
          this.setState({ loading: false });
        }
      },
    );
  };

  handleInstall = () => {
    this.doPluginAction(installPlugin);
  };

  handleUpdate = () => {
    this.doPluginAction(updatePlugin);
  };

  handleUninstall = () => {
    this.doPluginAction(uninstallPlugin);
  };

  handleTermsCheck = (checked: boolean) => {
    this.setState({ acceptTerms: checked });
  };

  renderBundled() {
    const { plugin } = this.props;

    return (
      <div className="it__js-actions">
        {isAvailablePlugin(plugin) && (
          <div>
            <p className="sw:mb-1">
              <FormattedMessage id="marketplace.available_under_commercial_license" />
            </p>
            {plugin.homepageUrl && (
              <Link target="_blank" to={plugin.homepageUrl}>
                <FormattedMessage id="marketplace.learn_more" />
              </Link>
            )}
          </div>
        )}
        {isInstalledPlugin(plugin) && (
          <p>
            <IconCheck className="sw:mr-1" color="echoes-color-icon-success" />
            <FormattedMessage id="marketplace.installed" />
          </p>
        )}
        {isInstalledPlugin(plugin) && plugin.updates && plugin.updates.length > 0 && (
          <div className="sw:mt-2">
            {plugin.updates.map((update, idx) => (
              <PluginUpdateButton
                disabled={this.state.loading}
                key={idx}
                onClick={this.handleUpdate}
                update={update}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  render() {
    const { plugin } = this.props;

    if (plugin.editionBundled) {
      return this.renderBundled();
    }

    const { loading } = this.state;
    return (
      <div className="it__js-actions">
        {isAvailablePlugin(plugin) && plugin.termsAndConditionsUrl && (
          <div className="sw:flex sw:items-center sw:flex-wrap sw:mb-2">
            <Checkbox
              checked={this.state.acceptTerms}
              id={'plugin-terms-' + plugin.key}
              onCheck={this.handleTermsCheck}
            >
              <span className="sw:ml-2">
                <FormattedMessage id="marketplace.i_accept_the" />
              </span>
            </Checkbox>
            <Link className="sw:whitespace-nowrap sw:ml-1" to={plugin.termsAndConditionsUrl}>
              <FormattedMessage id="marketplace.terms_and_conditions" />
            </Link>
          </div>
        )}
        <Spinner className="sw:my-2" isLoading={loading} />
        {isInstalledPlugin(plugin) && (
          <>
            {plugin.updates?.map((update, idx) => (
              <div className="sw:inline-block sw:mr-2 sw:mb-2" key={idx}>
                <PluginUpdateButton
                  disabled={loading}
                  onClick={this.handleUpdate}
                  update={update}
                />
              </div>
            ))}
            <Tooltip content={getIntl().formatMessage({ id: 'marketplace.requires_restart' })}>
              <Button
                isDisabled={loading}
                onClick={this.handleUninstall}
                variety={ButtonVariety.DangerOutline}
              >
                <FormattedMessage id="marketplace.uninstall" />
              </Button>
            </Tooltip>
          </>
        )}
        {isAvailablePlugin(plugin) && (
          <Tooltip content={getIntl().formatMessage({ id: 'marketplace.requires_restart' })}>
            <Button
              isDisabled={
                loading || (plugin.termsAndConditionsUrl != null && !this.state.acceptTerms)
              }
              onClick={this.handleInstall}
            >
              <FormattedMessage id="marketplace.install" />
            </Button>
          </Tooltip>
        )}
      </div>
    );
  }
}
