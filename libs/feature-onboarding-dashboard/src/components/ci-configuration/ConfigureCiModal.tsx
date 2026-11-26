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
  Checkbox,
  FormFieldWidth,
  MessageCallout,
  MessageVariety,
  Modal,
  Select,
  Text,
  TextInput,
} from '@sonarsource/echoes-react';
import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useOnboardingOrganizationKey } from '~adapters/queries/onboarding';
import { getApiErrorMessage } from '~shared/helpers/backend-errors';
import { isValidCiActionsSecretName } from '~shared/helpers/ci-configuration';
import { useCreateCiConfigurationRunMutation } from '~shared/queries/ci-configuration';
import {
  CiConfigurationCredentialType,
  CiConfigurationProvider,
  CiConfigurationTriggerOn,
} from '~shared/types/ci-configuration';
import { OnboardingDopSetting } from '~shared/types/onboarding';
import {
  OnboardingDashboardAction,
  OnboardingDashboardSurface,
} from '~shared/types/onboarding-dashboard-telemetry';
import {
  OnboardingDashboardSurfaceProvider,
  useOnboardingDashboardTracking,
} from '../telemetry/OnboardingDashboardTelemetry';
import {
  getCiProviderMessageKey,
  getTriggerOnLabelKey,
  TRIGGER_ON_OPTIONS,
} from './ciConfigurationLabels';

interface Props {
  onClose: VoidFunction;
  onStarted: (runId: string) => void;
  projectKeys: readonly string[];
  /** The platform of the selected projects: a run targets one. */
  provider: CiConfigurationProvider;
  /** The configurations of the platform to act through, none when the platform has a single one. */
  settings: readonly OnboardingDopSetting[];
}

const PREFIX = 'onboarding_dashboard.ci_configuration.form';

/**
 * Collects what a CI configuration run needs — the configuration of the platform to act through,
 * a few options and the personal access token — and starts it. The advanced settings of the API
 * (scanner properties, a custom job template) are deliberately left out. On GitHub the options of
 * a GitLab job (stage, allow failure) do not exist, and the name of the Actions secret holding the
 * SonarQube token can be changed.
 *
 * The token lives in this component's state only: it is sent once, never read back, and dropped
 * from the mutation state as soon as the request settles. The form is unmounted when it closes.
 */
export function ConfigureCiModal(props: Readonly<Props>) {
  return (
    <OnboardingDashboardSurfaceProvider surface={OnboardingDashboardSurface.ConfigureCiModal}>
      <ConfigureCiForm {...props} />
    </OnboardingDashboardSurfaceProvider>
  );
}

function ConfigureCiForm({ onClose, onStarted, projectKeys, provider, settings }: Readonly<Props>) {
  const { formatMessage } = useIntl();
  const { trackActionSelected } = useOnboardingDashboardTracking();
  const organizationKey = useOnboardingOrganizationKey();
  const { isPending, mutate, reset } = useCreateCiConfigurationRunMutation({ organizationKey });

  const [selectedSettingKey, setSelectedSettingKey] = useState<string | undefined>(undefined);
  const [triggerOn, setTriggerOn] = useState(CiConfigurationTriggerOn.Both);
  const [stage, setStage] = useState('');
  const [allowFailure, setAllowFailure] = useState(false);
  const [secretName, setSecretName] = useState('');
  const [isDryRun, setIsDryRun] = useState(false);
  const [token, setToken] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  const isGithub = provider === CiConfigurationProvider.Github;
  const settingKey = selectedSettingKey ?? (settings.length === 1 ? settings[0].key : undefined);
  const trimmedSecretName = secretName.trim();
  const isSecretNameInvalid =
    trimmedSecretName !== '' && !isValidCiActionsSecretName(trimmedSecretName);
  const isSettingRequired = settings.length > 0;
  const canSubmit =
    (settingKey !== undefined || !isSettingRequired) &&
    token.trim() !== '' &&
    projectKeys.length > 0 &&
    !isSecretNameInvalid;

  const submit = () => {
    if (settingKey === undefined && isSettingRequired) {
      return;
    }

    trackActionSelected(OnboardingDashboardAction.StartCiConfigurationRun);
    setErrorMessage(undefined);

    mutate(
      {
        credential: {
          token: token.trim(),
          type: CiConfigurationCredentialType.PersonalAccessToken,
        },
        dopSettingKey: settingKey,
        dryRun: isDryRun,
        options: isGithub
          ? {
              sonarTokenVarName: trimmedSecretName === '' ? undefined : trimmedSecretName,
              triggerOn,
            }
          : {
              allowFailure,
              stage: stage.trim() === '' ? undefined : stage.trim(),
              triggerOn,
            },
        provider,
        selection: { projectKeys: [...projectKeys] },
      },
      {
        onError: (error) => {
          setErrorMessage(
            getApiErrorMessage(error) ??
              formatMessage({ id: 'onboarding_dashboard.ci_configuration.form.error.fallback' }),
          );
        },
        onSettled: () => {
          reset();
        },
        onSuccess: ({ id }) => {
          setToken('');
          onStarted(id);
        },
      },
    );
  };

  return (
    <Modal
      content={
        <div className="sw:flex sw:flex-col sw:gap-6">
          <Text isHighlighted>
            {formatMessage(
              { id: 'onboarding_dashboard.ci_configuration.selection.summary' },
              { count: projectKeys.length },
            )}
          </Text>

          {errorMessage !== undefined && (
            <MessageCallout announcementMode="alert" variety={MessageVariety.Danger}>
              {errorMessage}
            </MessageCallout>
          )}

          {isSettingRequired && (
            <Select
              data={settings.map((setting) => ({ label: setting.key, value: setting.key }))}
              helpText={formatMessage({ id: `${PREFIX}.setting.help` })}
              isNotClearable
              isRequired
              label={formatMessage({
                id: getCiProviderMessageKey(`${PREFIX}.setting.label`, provider),
              })}
              onChange={(value) => {
                setSelectedSettingKey(value ?? undefined);
              }}
              value={settingKey}
              width={FormFieldWidth.Large}
            />
          )}

          <Select
            data={TRIGGER_ON_OPTIONS[provider].map((option) => ({
              label: formatMessage({ id: getTriggerOnLabelKey(option, provider) }),
              value: option,
            }))}
            isNotClearable
            label={formatMessage({ id: `${PREFIX}.trigger.label` })}
            onChange={(value) => {
              setTriggerOn(
                TRIGGER_ON_OPTIONS[provider].find((option) => option === value) ?? triggerOn,
              );
            }}
            value={triggerOn}
            width={FormFieldWidth.Large}
          />

          {isGithub ? (
            <TextInput
              autoComplete="off"
              helpText={formatMessage({ id: `${PREFIX}.secret_name.help` })}
              label={formatMessage({ id: `${PREFIX}.secret_name.label` })}
              messageInvalid={formatMessage({ id: `${PREFIX}.secret_name.invalid` })}
              onChange={(event) => {
                setSecretName(event.target.value);
              }}
              placeholder="SONAR_TOKEN"
              validation={isSecretNameInvalid ? 'invalid' : 'none'}
              value={secretName}
              width={FormFieldWidth.Medium}
            />
          ) : (
            <>
              <TextInput
                helpText={formatMessage({
                  id: 'onboarding_dashboard.ci_configuration.form.stage.help',
                })}
                label={formatMessage({
                  id: 'onboarding_dashboard.ci_configuration.form.stage.label',
                })}
                onChange={(event) => {
                  setStage(event.target.value);
                }}
                value={stage}
                width={FormFieldWidth.Medium}
              />

              <Checkbox
                checked={allowFailure}
                label={formatMessage({
                  id: 'onboarding_dashboard.ci_configuration.form.allow_failure.label',
                })}
                onCheck={(checked) => {
                  setAllowFailure(checked === true);
                }}
              />
            </>
          )}

          <Checkbox
            checked={isDryRun}
            helpText={formatMessage({
              id: getCiProviderMessageKey(`${PREFIX}.dry_run.help`, provider),
            })}
            label={formatMessage({ id: `${PREFIX}.dry_run.label` })}
            onCheck={(checked) => {
              setIsDryRun(checked === true);
            }}
          />

          <TextInput
            autoComplete="off"
            helpText={formatMessage({
              id: getCiProviderMessageKey(`${PREFIX}.token.help`, provider),
            })}
            isRequired
            label={formatMessage({
              id: getCiProviderMessageKey(`${PREFIX}.token.label`, provider),
            })}
            onChange={(event) => {
              setToken(event.target.value);
            }}
            type="password"
            value={token}
            width={FormFieldWidth.Large}
          />
        </div>
      }
      description={formatMessage({
        id: getCiProviderMessageKey(`${PREFIX}.description`, provider),
      })}
      isOpen
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onClose();
        }
      }}
      primaryButton={
        <Button
          isDisabled={!canSubmit}
          isLoading={isPending}
          onClick={submit}
          variety={ButtonVariety.Primary}
        >
          {formatMessage({ id: 'onboarding_dashboard.ci_configuration.form.submit' })}
        </Button>
      }
      secondaryButton={
        <Button isDisabled={isPending} onClick={onClose} variety={ButtonVariety.Default}>
          {formatMessage({ id: 'cancel' })}
        </Button>
      }
      title={formatMessage({ id: 'onboarding_dashboard.ci_configuration.form.title' })}
    />
  );
}
