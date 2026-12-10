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

import { Link, MessageCallout, MessageVariety, Spinner } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage } from 'react-intl';
import { useAlmIconSrc } from '~adapters/helpers/almIcons';
import { Accordion } from '~design-system';
import SearchHighlighter from '~shared/components/SearchHighlighter';
import { queryToSearchString } from '~shared/helpers/query';
import { AzureProject, AzureRepository } from '~sq-server-commons/types/alm-integration';
import { AlmKeys } from '~sq-server-commons/types/alm-settings';
import { CreateProjectModes } from '~sq-server-commons/types/create-project';
import AlmRepoItem from '../components/AlmRepoItem';
import { ScrollableRepositoryBox } from '../components/ScrollableRepositoryBox';
import SelectAllRepositoriesCheckbox from '../components/SelectAllRepositoriesCheckbox';
import { RepositorySelection } from '../useRepositorySelection';
import { getAzureRepositoryKey } from './utils';

export interface AzureProjectAccordionProps {
  loading: boolean;
  onOpen: (key: string) => void;
  project: AzureProject;
  repositories?: AzureRepository[];
  searchQuery?: string;
  selection: RepositorySelection;
  startsOpen: boolean;
}

export default function AzureProjectAccordion(props: AzureProjectAccordionProps) {
  const { loading, startsOpen, project, repositories = [], searchQuery, selection } = props;

  const [open, setOpen] = React.useState(startsOpen);
  const handleClick = () => {
    if (!open) {
      props.onOpen(project.name);
    }
    setOpen(!open);
  };

  const iconUrl = useAlmIconSrc(AlmKeys.Azure);

  const selectableKeys = repositories
    .filter((r) => r.sqProjectKey === undefined)
    .map(getAzureRepositoryKey);

  return (
    <Accordion
      header={
        <span title={project.description}>
          <SearchHighlighter term={searchQuery}>{project.name}</SearchHighlighter>
        </span>
      }
      onClick={handleClick}
      open={open}
    >
      {/* eslint-disable-next-line local-rules/no-conditional-rendering-of-spinner*/}
      {open && (
        <Spinner isLoading={loading}>
          {repositories.length === 0 ? (
            <MessageCallout variety={MessageVariety.Warning}>
              <FormattedMessage
                id="onboarding.create_project.azure.no_repositories"
                values={{
                  link: (
                    <Link
                      to={{
                        pathname: '/projects/create',
                        search: queryToSearchString({
                          mode: CreateProjectModes.AzureDevOps,
                          resetPat: 1,
                        }),
                      }}
                    >
                      <FormattedMessage id="onboarding.create_project.update_your_token" />
                    </Link>
                  ),
                }}
              />
            </MessageCallout>
          ) : (
            <>
              <div className="sw:mb-4">
                <SelectAllRepositoriesCheckbox
                  selectableKeys={selectableKeys}
                  selection={selection}
                />
              </div>
              <ScrollableRepositoryBox>
                <ul className="sw:flex sw:flex-col">
                  {repositories.map((r) => (
                    <AlmRepoItem
                      almIconSrc={iconUrl}
                      almKey={getAzureRepositoryKey(r)}
                      hasBorder={false}
                      key={r.name}
                      multiple
                      onCheck={selection.toggle}
                      primaryTextNode={
                        <span title={r.name}>
                          <SearchHighlighter term={searchQuery}>{r.name}</SearchHighlighter>
                        </span>
                      }
                      selected={selection.selected.has(getAzureRepositoryKey(r))}
                      sqProjectKey={r.sqProjectKey}
                    />
                  ))}
                </ul>
              </ScrollableRepositoryBox>
            </>
          )}
        </Spinner>
      )}
    </Accordion>
  );
}
