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

import {
  Button,
  ButtonVariety,
  LinkStandalone,
  MessageCallout,
  Modal,
} from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useAppState } from '../../context/app-state/withAppStateContext';

import { EditionKey } from '../../types/editions';
import { SystemUpgrade } from '../../types/system';
import {
  MESSAGE_CALLOUT_VARIANT,
  selectUpgradeSections,
} from '../../utils/update-notification-helpers';
import { SystemUpgradeItem } from './SystemUpgradeItem';
import { UpdateUseCase } from './utils';

interface Props {
  latestLTA?: string;
  onClose: () => void;
  systemUpgrades: SystemUpgrade[];
  updateUseCase: UpdateUseCase;
}

export function SystemUpgradeForm(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const appState = useAppState();

  const { latestLTA, onClose, updateUseCase, systemUpgrades } = props;

  const isCommunityBuildRunning = appState.edition === EditionKey.community;

  const alertVariant =
    updateUseCase !== UpdateUseCase.NewVersion ? MESSAGE_CALLOUT_VARIANT[updateUseCase] : undefined;

  const sections = selectUpgradeSections(systemUpgrades, appState.version, latestLTA);

  return (
    <Modal
      content={
        <div className="sw:flex sw:flex-col sw:gap-y-10 sw:mt-4">
          {alertVariant && (
            <MessageCallout className={`it__upgrade-alert-${updateUseCase}`} variety={alertVariant}>
              <FormattedMessage id={`admin_notification.update.${updateUseCase}`} />
            </MessageCallout>
          )}

          {sections.map((section) => (
            <SystemUpgradeItem
              edition={appState.edition}
              key={section.upgrades[0].version}
              kinds={section.kinds}
              systemUpgrades={section.upgrades}
            />
          ))}
        </div>
      }
      {...(isCommunityBuildRunning && {
        description: formatMessage({
          id: 'admin_notification.update.new_sqs_version_when_running_sqcb.upgrade',
        }),
      })}
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      primaryButton={
        !isCommunityBuildRunning && (
          <LinkStandalone
            className="sw:mr-8"
            to="https://www.sonarsource.com/products/sonarqube/downloads/?referrer=sonarqube"
          >
            <FormattedMessage id="system.see_sonarqube_downloads" />
          </LinkStandalone>
        )
      }
      secondaryButton={
        <Button onClick={onClose} variety={ButtonVariety.Default}>
          <FormattedMessage id="cancel" />
        </Button>
      }
      title={formatMessage({
        id: isCommunityBuildRunning
          ? 'admin_notification.update.new_sqs_version_when_running_sqcb.modal'
          : 'system.system_upgrade',
      })}
    />
  );
}
