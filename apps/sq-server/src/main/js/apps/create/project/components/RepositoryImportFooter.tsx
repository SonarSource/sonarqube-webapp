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

import { Button, ButtonSize, ButtonVariety, Divider, Text } from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';

interface RepositoryImportFooterProps {
  onImport: () => void;
  selectedCount: number;
}

export default function RepositoryImportFooter(props: Readonly<RepositoryImportFooterProps>) {
  const { onImport, selectedCount } = props;

  const { formatMessage } = useIntl();

  return (
    <>
      <div className="sw:mx-[-1.5rem]">
        <Divider />
      </div>

      <div className="sw:mt-4 sw:flex sw:items-center sw:gap-4">
        <Button
          className="js-set-up-projects"
          isDisabled={selectedCount === 0}
          onClick={onImport}
          size={ButtonSize.Large}
          variety={ButtonVariety.Primary}
        >
          {formatMessage({ id: 'onboarding.create_project.import' })}
        </Button>

        {selectedCount > 0 && (
          <Text isSubtle>
            <FormattedMessage
              id="onboarding.create_project.x_repositories_selected"
              values={{ count: selectedCount }}
            />
          </Text>
        )}
      </div>
    </>
  );
}
