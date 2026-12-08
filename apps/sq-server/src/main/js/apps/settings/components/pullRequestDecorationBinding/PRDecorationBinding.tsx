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

import { cloneDeep, noop } from 'lodash';
import * as React from 'react';
import { useIntl } from 'react-intl';
import { getAlmSettings, validateProjectAlmBinding } from '~sq-server-commons/api/alm-settings';
import withCurrentUserContext from '~sq-server-commons/context/current-user/withCurrentUserContext';
import { hasGlobalPermission } from '~sq-server-commons/helpers/users';
import {
  useCredentialCheckQuery,
  useDeleteProjectAlmBindingMutation,
  useProjectBindingQuery,
  useSavePersonalAccessTokenMutation,
  useSetProjectBindingMutation,
} from '~sq-server-commons/queries/devops-integration';
import {
  AlmKeys,
  AlmSettingsInstance,
  ProjectAlmBindingConfigurationErrors,
  ProjectAlmBindingResponse,
} from '~sq-server-commons/types/alm-settings';
import { Permissions } from '~sq-server-commons/types/permissions';
import { Component } from '~sq-server-commons/types/types';
import { CurrentUser } from '~sq-server-commons/types/users';
import { tokenExistedBefore } from '../../../create/project/utils';
import PRDecorationBindingRenderer from './PRDecorationBindingRenderer';

type FormData = Omit<ProjectAlmBindingResponse, 'alm'>;

interface Props {
  component: Component;
  currentUser: CurrentUser;
}

interface State {
  checkingConfiguration: boolean;
  configurationErrors?: ProjectAlmBindingConfigurationErrors;
  formData: FormData;
  instances: AlmSettingsInstance[];
  isChanged: boolean;
  isConfigured: boolean;
  isValid: boolean;
  loading: boolean;
  originalData?: FormData;
  successfullyUpdated: boolean;
  updating: boolean;
}

const REQUIRED_FIELDS_BY_ALM: {
  [almKey in AlmKeys]: Array<keyof Omit<FormData, 'key'>>;
} = {
  [AlmKeys.Azure]: ['repository', 'slug'],
  [AlmKeys.BitbucketServer]: ['repository', 'slug'],
  [AlmKeys.BitbucketCloud]: ['repository'],
  [AlmKeys.GitHub]: ['repository'],
  [AlmKeys.GitLab]: ['repository'],
};

const INITIAL_FORM_DATA = { key: '', repository: '', monorepo: false };

export const isDataSame = (
  {
    key,
    repository = '',
    slug = '',
    summaryCommentEnabled = false,
    monorepo = false,
    inlineAnnotationsEnabled = true,
  }: Partial<FormData>,
  {
    key: oKey = '',
    repository: oRepository = '',
    slug: oSlug = '',
    summaryCommentEnabled: osummaryCommentEnabled = false,
    monorepo: omonorepo = false,
    inlineAnnotationsEnabled: oInlineAnnotationsEnabled = true,
  }: Partial<FormData>,
) => {
  return (
    key === oKey &&
    repository === oRepository &&
    slug === oSlug &&
    summaryCommentEnabled === osummaryCommentEnabled &&
    monorepo === omonorepo &&
    inlineAnnotationsEnabled === oInlineAnnotationsEnabled
  );
};

export function PRDecorationBinding(props: Props) {
  const { component, currentUser } = props;
  const [formData, setFormData] = React.useState<FormData>(cloneDeep(INITIAL_FORM_DATA));
  const [instances, setInstances] = React.useState<AlmSettingsInstance[]>([]);
  const [configurationErrors, setConfigurationErrors] = React.useState(undefined);
  const [loading, setLoading] = React.useState(true);
  const [successfullyUpdated, setSuccessfullyUpdated] = React.useState(false);
  const [checkingConfiguration, setCheckingConfiguration] = React.useState(false);
  const { data: originalData } = useProjectBindingQuery(component.key);
  const { mutateAsync: deleteMutation, isPending: isDeleting } = useDeleteProjectAlmBindingMutation(
    component.key,
  );
  const { mutateAsync: updateMutation, isPending: isUpdating } = useSetProjectBindingMutation();
  const { mutateAsync: saveCredentialsMutation, isPending: isSavingCredentials } =
    useSavePersonalAccessTokenMutation();
  const { formatMessage } = useIntl();
  const [password, setPassword] = React.useState('');
  const [username, setUsername] = React.useState('');
  const [credentialError, setCredentialError] = React.useState<string | undefined>();

  const isConfigured = !!originalData;
  const updating = isDeleting || isUpdating || isSavingCredentials;

  const isValid = React.useMemo(() => {
    const validateForm = ({ key, ...additionalFields }: State['formData']) => {
      const selected = instances.find((i) => i.key === key);
      if (!key || !selected) {
        return false;
      }
      return REQUIRED_FIELDS_BY_ALM[selected.alm].reduce(
        (result: boolean, field) => result && Boolean(additionalFields[field]),
        true,
      );
    };

    return validateForm(formData);
  }, [formData, instances]);

  const isChanged = !isDataSame(formData, originalData ?? cloneDeep(INITIAL_FORM_DATA));

  // Saving a binding requires the Create Projects permission, and so do checking and setting a
  // credential. GitHub uses an app user token that cannot be checked here, so it is left out. The
  // result only matters once the form has changed.
  const selectedInstance = instances.find((i) => i.key === formData.key);
  const canCreateProjects = hasGlobalPermission(currentUser, Permissions.ProjectCreation);
  const isCredentialCheckEnabled =
    isChanged &&
    canCreateProjects &&
    selectedInstance !== undefined &&
    selectedInstance.alm !== AlmKeys.GitHub;
  const { data: credentialCheck, isLoading: isCheckingCredentials } = useCredentialCheckQuery(
    formData.key,
    { enabled: isCredentialCheckEnabled },
  );
  const areCredentialsRequired = isCredentialCheckEnabled && credentialCheck?.status === false;
  // A valid GitLab token can still have no access to the project, so the user can replace it.
  const areCredentialsOptional =
    isCredentialCheckEnabled &&
    selectedInstance?.alm === AlmKeys.GitLab &&
    credentialCheck?.status === true;
  const hasRequiredCredentials =
    !areCredentialsRequired ||
    (Boolean(password) && (selectedInstance?.alm !== AlmKeys.BitbucketCloud || Boolean(username)));

  React.useEffect(() => {
    fetchDefinitions();
  }, []);

  React.useEffect(() => {
    checkConfiguration();
  }, [originalData]);

  React.useEffect(() => {
    setFormData((formData) => originalData ?? formData);
  }, [originalData]);

  const fetchDefinitions = () => {
    const project = component.key;

    return getAlmSettings(project)
      .then((instances) => {
        setInstances(instances || []);
        setConfigurationErrors(undefined);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  const resetCredentials = () => {
    setPassword('');
    setUsername('');
    setCredentialError(undefined);
  };

  const handleReset = () => {
    deleteMutation()
      .then(() => {
        setFormData({
          key: '',
          repository: '',
          slug: '',
          monorepo: false,
        });
        resetCredentials();
        setSuccessfullyUpdated(true);
        setConfigurationErrors(undefined);
      })
      .catch(() => {});
  };

  const submitProjectAlmBinding = (
    alm: AlmKeys,
    key: string,
    almSpecificFields: Omit<FormData, 'key'>,
  ): Promise<void> => {
    const almSetting = key;
    const {
      repository,
      slug = '',
      monorepo = false,
      inlineAnnotationsEnabled = true,
    } = almSpecificFields;
    const project = component.key;
    const projectName = component.name;

    const baseParams = {
      almSetting,
      project,
      projectName,
      repository,
      monorepo,
    };
    let updateParams;

    if (alm === AlmKeys.Azure) {
      updateParams = {
        alm,
        ...baseParams,
        inlineAnnotationsEnabled,
        slug,
      };
    } else if (alm === AlmKeys.BitbucketServer) {
      updateParams = {
        alm,
        ...baseParams,
        slug,
      };
    } else if (alm === AlmKeys.GitHub) {
      updateParams = {
        alm,
        ...baseParams,
        summaryCommentEnabled: almSpecificFields?.summaryCommentEnabled ?? true,
      };
    } else {
      updateParams = {
        alm,
        ...baseParams,
      };
    }

    return updateMutation(updateParams);
  };

  const checkConfiguration = async () => {
    const projectKey = component.key;

    if (!isConfigured) {
      return;
    }

    setCheckingConfiguration(true);
    setConfigurationErrors(undefined);

    const configurationErrors = await validateProjectAlmBinding(projectKey).catch((error) => error);

    setCheckingConfiguration(false);
    setConfigurationErrors(configurationErrors);
  };

  // Resolves to true when the binding can be saved: the stored credential is valid, or the new one was saved and checked.
  const saveCredentialsIfNeeded = async (almSetting: string) => {
    if (!areCredentialsRequired && !(areCredentialsOptional && password)) {
      return true;
    }

    const result = await saveCredentialsMutation({
      almSetting,
      pat: password,
      username: selectedInstance?.alm === AlmKeys.BitbucketCloud ? username : undefined,
    }).catch(noop);

    if (result === undefined) {
      return false;
    }

    if (!result.status) {
      setCredentialError(result.error ?? formatMessage({ id: 'default_error_message' }));
      return false;
    }

    resetCredentials();
    return true;
  };

  const handleSubmit = () => {
    const { key, ...additionalFields } = formData;

    if (!key || !selectedInstance) {
      return;
    }

    const saveBinding = async () => {
      if (!(await saveCredentialsIfNeeded(key))) {
        return;
      }

      await submitProjectAlmBinding(selectedInstance.alm, key, additionalFields);
      setSuccessfullyUpdated(true);
      await fetchDefinitions();
    };

    saveBinding().catch(noop);
  };

  const handleFieldChange = (id: keyof ProjectAlmBindingResponse, value: string | boolean) => {
    setFormData((formData) => ({
      ...formData,
      [id]: value,
    }));
    if (id === 'key') {
      resetCredentials();
    }
    setSuccessfullyUpdated(false);
  };

  const handlePasswordChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
    setCredentialError(undefined);
    setSuccessfullyUpdated(false);
  };

  const handleUsernameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(event.target.value);
    setCredentialError(undefined);
    setSuccessfullyUpdated(false);
  };

  const handleCheckConfiguration = async () => {
    await checkConfiguration();
  };

  return (
    <PRDecorationBindingRenderer
      canSave={canCreateProjects}
      checkingConfiguration={checkingConfiguration}
      configurationErrors={configurationErrors}
      credentials={
        (areCredentialsRequired || areCredentialsOptional) && selectedInstance
          ? {
              almSetting: selectedInstance,
              error: credentialError,
              isExpired:
                credentialCheck?.error !== undefined && tokenExistedBefore(credentialCheck.error),
              isOptional: areCredentialsOptional,
              onPasswordChange: handlePasswordChange,
              onUsernameChange: handleUsernameChange,
              password,
              username,
            }
          : undefined
      }
      formData={formData}
      instances={instances}
      isChanged={isChanged}
      isConfigured={isConfigured}
      isSysAdmin={hasGlobalPermission(currentUser, Permissions.Admin)}
      isValid={isValid && hasRequiredCredentials && !isCheckingCredentials}
      loading={loading}
      onCheckConfiguration={handleCheckConfiguration}
      onFieldChange={handleFieldChange}
      onReset={handleReset}
      onSubmit={handleSubmit}
      successfullyUpdated={successfullyUpdated}
      updating={updating}
    />
  );
}

export default withCurrentUserContext(PRDecorationBinding);
