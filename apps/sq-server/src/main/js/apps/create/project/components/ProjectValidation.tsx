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

import { Button, FormFieldWidth, IconDelete, TextInput } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import { isEmpty } from 'lodash';
import * as React from 'react';
import { Card } from '~design-system';
import { isDefined } from '~shared/helpers/types';
import { doesComponentExists } from '~sq-server-commons/api/components';
import { PROJECT_KEY_MAX_LEN } from '~sq-server-commons/helpers/constants';

import { validateProjectKey } from '~sq-server-commons/helpers/projects';
import { ProjectKeyValidationResult } from '~sq-server-commons/types/component';
import { PROJECT_NAME_MAX_LEN } from '../constants';
import { getSanitizedProjectKey } from '../utils';

import { FormattedMessage, useIntl } from 'react-intl';

interface Props<I extends string | number> {
  initialKey?: string;
  initialName?: string;
  monorepoSetupProjectKeys?: string[];
  onChange: (project: ProjectData<I>) => void;
  onRemove?: () => void;
  projectId?: I;
}

interface State {
  key: string;
  keyError?: ProjectKeyErrors;
  keyTouched: boolean;
  name: string;
  nameError?: boolean;
  nameTouched: boolean;
}

export interface ProjectData<I = string> {
  hasError: boolean;
  id?: I;
  key: string;
  name: string;
  touched: boolean;
}

enum ProjectKeyErrors {
  DuplicateKey = 'DUPLICATE_KEY',
  MonorepoDuplicateKey = 'MONOREPO_DUPLICATE_KEY',
  WrongFormat = 'WRONG_FORMAT',
}

const DEBOUNCE_DELAY = 250;

export default function ProjectValidation<I extends string | number>(props: Readonly<Props<I>>) {
  const { formatMessage } = useIntl();

  const {
    initialKey = '',
    initialName = '',
    monorepoSetupProjectKeys,
    onChange,
    projectId,
  } = props;
  const checkFreeKeyTimeout = React.useRef<NodeJS.Timeout | undefined>(undefined);
  const [project, setProject] = React.useState<State>({
    key: initialKey,
    name: initialName,
    keyTouched: false,
    nameTouched: false,
  });

  const { key, keyError, keyTouched, name, nameError, nameTouched } = project;

  React.useEffect(() => {
    onChange({
      hasError: keyError !== undefined || nameError !== undefined,
      id: projectId,
      key,
      name,
      touched: keyTouched || nameTouched,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, name, keyError, keyTouched, nameError, nameTouched]);

  const checkFreeKey = (keyVal: string) => {
    setProject((prevProject) => ({ ...prevProject, validatingKey: true }));

    doesComponentExists({ component: keyVal })
      .then((alreadyExist) => {
        setProject((prevProject) => {
          if (keyVal === prevProject.key) {
            return {
              ...prevProject,
              keyError: alreadyExist ? ProjectKeyErrors.DuplicateKey : undefined,
              validatingKey: false,
            };
          }
          return prevProject;
        });
      })
      .catch(() => {
        setProject((prevProject) => {
          if (keyVal === prevProject.key) {
            return {
              ...prevProject,
              keyError: undefined,
              validatingKey: false,
            };
          }
          return prevProject;
        });
      });
  };

  const handleProjectKeyChange = (projectKey: string, fromUI = false) => {
    const keyError = validateKey(projectKey);

    setProject((prevProject) => ({
      ...prevProject,
      key: projectKey,
      keyError,
      keyTouched: fromUI,
    }));
  };

  React.useEffect(() => {
    if (nameTouched && !keyTouched) {
      const sanitizedProjectKey = getSanitizedProjectKey(name);

      handleProjectKeyChange(sanitizedProjectKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, keyTouched]);

  React.useEffect(() => {
    if (!keyError && key !== '') {
      checkFreeKeyTimeout.current = setTimeout(() => {
        checkFreeKey(key);
        checkFreeKeyTimeout.current = undefined;
      }, DEBOUNCE_DELAY);
    }

    return () => {
      if (checkFreeKeyTimeout.current !== undefined) {
        clearTimeout(checkFreeKeyTimeout.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  React.useEffect(() => {
    if (
      (keyError === undefined || keyError === ProjectKeyErrors.MonorepoDuplicateKey) &&
      key !== ''
    ) {
      if (monorepoSetupProjectKeys?.indexOf(key) !== monorepoSetupProjectKeys?.lastIndexOf(key)) {
        setProject((prevProject) => ({
          ...prevProject,
          keyError: ProjectKeyErrors.MonorepoDuplicateKey,
        }));
      } else {
        setProject((prevProject) => {
          if (prevProject.keyError === ProjectKeyErrors.MonorepoDuplicateKey) {
            return {
              ...prevProject,
              keyError: undefined,
            };
          }

          return prevProject;
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monorepoSetupProjectKeys]);

  const handleProjectNameChange = (projectName: string, fromUI = false) => {
    setProject({
      ...project,
      name: projectName,
      nameError: validateName(projectName),
      nameTouched: fromUI,
    });
  };

  const validateKey = (projectKey: string) => {
    const result = validateProjectKey(projectKey);
    if (result !== ProjectKeyValidationResult.Valid) {
      return ProjectKeyErrors.WrongFormat;
    }
    return undefined;
  };

  const validateName = (projectName: string) => {
    if (isEmpty(projectName)) {
      return true;
    }
    return undefined;
  };

  const getMessageInvalid = () => {
    if (
      keyError === ProjectKeyErrors.DuplicateKey ||
      keyError === ProjectKeyErrors.MonorepoDuplicateKey
    ) {
      return formatMessage({ id: 'onboarding.create_project.project_key.duplicate_key' });
    }

    if (!isEmpty(key) && keyError === ProjectKeyErrors.WrongFormat) {
      return formatMessage({ id: 'onboarding.create_project.project_key.wrong_format' });
    }

    return formatMessage({ id: 'onboarding.create_project.project_key.error.empty' });
  };

  const touched = Boolean(keyTouched || nameTouched);
  const projectNameIsInvalid = nameTouched && nameError !== undefined;
  const projectKeyIsInvalid = touched && keyError !== undefined;
  const projectKeyInputId = isDefined(projectId) ? `project-key-${projectId}` : 'project-key';
  const projectNameInputId = isDefined(projectId) ? `project-name-${projectId}` : 'project-name';

  return (
    <>
      <TextInput
        autoFocus
        className={classNames({
          'js__is-invalid': projectNameIsInvalid,
        })}
        helpToggletipProps={{
          description: formatMessage({ id: 'onboarding.create_project.display_name.description' }),
        }}
        id={projectNameInputId}
        isRequired
        label={formatMessage({ id: 'onboarding.create_project.display_name' })}
        maxLength={PROJECT_NAME_MAX_LEN}
        messageInvalid={formatMessage({ id: 'onboarding.create_project.project_key.error.empty' })}
        minLength={1}
        onChange={(e) => {
          handleProjectNameChange(e.currentTarget.value, true);
        }}
        type="text"
        validation={projectNameIsInvalid ? 'invalid' : 'none'}
        value={name}
        width={FormFieldWidth.Large}
      />

      <TextInput
        className={classNames({
          'js__is-invalid': projectKeyIsInvalid,
        })}
        helpToggletipProps={{
          description: formatMessage({ id: 'onboarding.create_project.project_key.description' }),
        }}
        id={projectKeyInputId}
        isRequired
        label={formatMessage({ id: 'onboarding.create_project.project_key' })}
        maxLength={PROJECT_KEY_MAX_LEN}
        messageInvalid={getMessageInvalid()}
        messageValid={formatMessage({ id: 'onboarding.create_project.project_key.valid' })}
        minLength={1}
        onChange={(e) => {
          handleProjectKeyChange(e.currentTarget.value, true);
        }}
        type="text"
        validation={projectKeyIsInvalid ? 'invalid' : 'none'}
        value={key}
        width={FormFieldWidth.Large}
      />
    </>
  );
}

export function ProjectValidationCard<I extends string | number>({
  initialKey,
  initialName,
  monorepoSetupProjectKeys,
  onChange,
  onRemove,
  projectId,
  ...cardProps
}: Readonly<
  Props<I> & Omit<React.ComponentPropsWithoutRef<typeof Card>, 'onChange' | 'children'>
>) {
  return (
    <Card {...cardProps}>
      <ProjectValidation
        initialKey={initialKey}
        initialName={initialName}
        monorepoSetupProjectKeys={monorepoSetupProjectKeys}
        onChange={onChange}
        projectId={projectId}
      />
      <Button className="sw:mt-4 sw:mr-4" onClick={onRemove} prefix={<IconDelete />} type="button">
        <FormattedMessage id="onboarding.create_project.monorepo.remove_project" />
      </Button>
    </Card>
  );
}
