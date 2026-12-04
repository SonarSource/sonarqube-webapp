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
  LinkHighlight,
  LinkStandalone,
  Tooltip,
} from '@sonarsource/echoes-react';
import { FormattedMessage, useIntl } from 'react-intl';

import { SonarLintLogo } from '../../logos/SonarLintLogo';

const SONARLINT_URL =
  'https://www.sonarsource.com/products/sonarlint/features/connected-mode/?referrer=sonarqube-quick-fix';

type SonarLintBadgeVariant = 'button' | 'compact' | 'link';

interface Props {
  variant?: SonarLintBadgeVariant;
}

export default function SonarLintBadge({ variant = 'link' }: Readonly<Props>) {
  switch (variant) {
    case 'compact':
      return <SonarLintBadgeCompact />;
    case 'button':
      return <SonarLintBadgeButton />;
    case 'link':
    default:
      return <SonarLintBadgeFull />;
  }
}

function SonarLintBadgeFull() {
  const { formatMessage } = useIntl();

  return (
    <Tooltip content={formatMessage({ id: 'issue.quick_fix_available_with_sonarlint_no_link' })}>
      <LinkStandalone
        className="sw:flex sw:items-center"
        highlight={LinkHighlight.Default}
        iconLeft={<SonarLintLogo />}
        to={SONARLINT_URL}
      >
        <FormattedMessage id="issue.quick_fix" />
      </LinkStandalone>
    </Tooltip>
  );
}

function SonarLintBadgeCompact() {
  const { formatMessage } = useIntl();

  return (
    <Tooltip content={<FormattedMessage id="issue.quick_fix_available_with_sonarlint_no_link" />}>
      <div className="sw:flex sw:items-center">
        <LinkStandalone to={SONARLINT_URL}>
          <SonarLintLogo
            className="it__issues-sonarlint-quick-fix"
            description={formatMessage({ id: 'issue.quick_fix_available_with_sonarlint_no_link' })}
          />
        </LinkStandalone>
      </div>
    </Tooltip>
  );
}

function SonarLintBadgeButton() {
  const { formatMessage } = useIntl();

  return (
    <Tooltip content={formatMessage({ id: 'issue.quick_fix_available_with_sonarlint_no_link' })}>
      <Button prefix={<SonarLintLogo />} to={SONARLINT_URL} variety={ButtonVariety.Default}>
        {formatMessage({ id: 'issue.quick_fix' })}
      </Button>
    </Tooltip>
  );
}
