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

import styled from '@emotion/styled';
import { Checkbox, cssVar, Link, LinkHighlight } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import { useEffect, useRef } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useLocation } from '~shared/components/hoc/withRouter';
import { IssueTags } from '~shared/components/issues/IssueTags';
import { getBranchLikeQuery } from '~shared/helpers/branch-like';
import { SOFTWARE_QUALITY_LABELS } from '~shared/helpers/l10n';
import { SoftwareImpactSeverity, SoftwareQuality } from '~shared/types/clean-code-taxonomy';
import { IssueSeverity } from '~shared/types/issues';
import { setIssueSeverity } from '../../../api/issues';
import { useComponent } from '../../../context/componentContext/withComponentContext';
import { addGlobalSuccessMessage, BasicSeparator } from '../../../design-system';

import { getIssuesUrl } from '../../../helpers/urls';
import { getComponentIssuesUrl } from '~shared/helpers/urls';
import { BranchLike } from '../../../types/branch-like';
import { IssueActions } from '../../../types/issues';
import { Issue } from '../../../types/types';
import { areMyIssuesSelected, parseQuery, serializeQuery } from '../../../utils/issues-utils';
import SoftwareImpactPillList from '../../shared/SoftwareImpactPillList';
import { updateIssue } from '../actions';
import { useSetIssueTags } from '../hooks/useSetIssueTags';
import IssueTagsPopup from '../popups/IssueTagsPopup';
import IssueActionsBar from './IssueActionsBar';
import IssueMetaBar from './IssueMetaBar';
import IssueTitleBar from './IssueTitleBar';

interface Props {
  additionalIssueActions?: React.ComponentType<{ issue: Issue }>[];
  branchLike?: BranchLike;
  checked?: boolean;
  currentPopup?: string;
  displayWhyIsThisAnIssue?: boolean;
  isShortcutEnabled?: boolean;
  issue: Issue;
  onAssign: (login: string) => void;
  onChange: (issue: Issue) => void;
  onCheck?: (issue: string) => void;
  onSelect: (issueKey: string) => void;
  selected: boolean;
  togglePopup: (popup: string, show: boolean | void) => void;
}

export default function IssueView(props: Readonly<Props>) {
  const {
    additionalIssueActions,
    branchLike,
    checked,
    currentPopup,
    displayWhyIsThisAnIssue,
    isShortcutEnabled,
    issue,
    onAssign,
    onChange,
    onCheck,
    onSelect,
    selected,
    togglePopup,
  } = props;
  const intl = useIntl();
  const { formatMessage } = intl;
  const nodeRef = useRef<HTMLLIElement>(null);
  const { component } = useComponent();
  const location = useLocation();
  const query = parseQuery(location.query);

  const hasCheckbox = onCheck != null;
  const canSetSeverity = issue.actions.includes(IssueActions.SetSeverity);

  const { canSetTags, setTags } = useSetIssueTags(issue, onChange);

  const handleCheck = () => {
    if (onCheck) {
      onCheck(issue.key);
    }
  };

  const setSeverity = (
    severity: IssueSeverity | SoftwareImpactSeverity,
    quality?: SoftwareQuality,
  ) => {
    const { issue } = props;

    const data = quality
      ? { issue: issue.key, impact: `${quality}=${severity}` }
      : { issue: issue.key, severity: severity as IssueSeverity };

    const severityBefore = quality
      ? issue.impacts.find((impact) => impact.softwareQuality === quality)?.severity
      : issue.severity;

    const linkQuery = {
      ...getBranchLikeQuery(branchLike),
      ...serializeQuery(query),
      myIssues: areMyIssuesSelected(location.query) ? 'true' : undefined,
      open: issue.key,
    };

    return updateIssue(
      onChange,
      setIssueSeverity(data).then((r) => {
        addGlobalSuccessMessage(
          <FormattedMessage
            id="issue.severity.updated_notification"
            values={{
              issueLink: (
                <Link
                  highlight={LinkHighlight.Default}
                  to={
                    component
                      ? getComponentIssuesUrl(component.key, linkQuery)
                      : getIssuesUrl(linkQuery)
                  }
                >
                  {formatMessage(
                    {
                      id: `issue.severity.updated_notification.link.${!quality ? 'standard' : 'mqr'}`,
                    },
                    {
                      type: formatMessage({
                        id: ['issue.type', issue.type].join('.'),
                      }).toLowerCase(),
                    },
                  )}
                </Link>
              ),
              quality: quality
                ? formatMessage({ id: SOFTWARE_QUALITY_LABELS[quality] })
                : undefined,
              before: formatMessage({
                id: [quality ? 'severity_impact' : 'severity', severityBefore ?? ''].join('.'),
              }),
              after: formatMessage({
                id: [quality ? 'severity_impact' : 'severity', severity].join('.'),
              }),
            }}
          />,
        );

        return r;
      }),
    );
  };
  useEffect(() => {
    if (selected && nodeRef.current) {
      nodeRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [selected]);

  return (
    <IssueItem
      className={classNames('it__issue-item sw:p-3 sw:mb-4 sw:rounded-1', {
        selected,
      })}
      onClick={() => {
        onSelect(issue.key);
      }}
      ref={nodeRef}
    >
      <section aria-label={issue.message} className="sw:flex sw:gap-3">
        {hasCheckbox && (
          <span className="sw:mt-25 sw:ml-1 sw:self-start">
            <Checkbox
              ariaLabel={formatMessage(
                { id: 'issues.action_select.label' },
                { 0: String(issue.message) },
                { ignoreTag: true },
              )}
              checked={checked ?? false}
              onCheck={handleCheck}
              title={formatMessage({ id: 'issues.action_select' })}
            />
          </span>
        )}

        <div className="sw:flex sw:flex-col sw:grow sw:min-w-0">
          <IssueTitleBar
            branchLike={branchLike}
            displayWhyIsThisAnIssue={displayWhyIsThisAnIssue}
            issue={issue}
          />

          <div className="sw:mt-3 sw:flex sw:items-start">
            <SoftwareImpactPillList
              data-guiding-id="issue-2"
              issueSeverity={issue.severity as IssueSeverity}
              issueType={issue.type}
              onSetSeverity={canSetSeverity ? setSeverity : undefined}
              softwareImpacts={issue.impacts}
            />
            <div className="sw:grow-0 sw:ml-auto sw:whitespace-nowrap">
              <IssueTags
                canSetTags={canSetTags}
                className="js-issue-edit-tags sw:typo-sm"
                isOpen={currentPopup === 'edit-tags' && canSetTags}
                isShortcutEnabled={isShortcutEnabled}
                issue={issue}
                overlay={<IssueTagsPopup selectedTags={issue.tags ?? []} setTags={setTags} />}
                selectedIssueKey={selected ? issue.key : undefined}
                togglePopup={togglePopup}
              />
            </div>
          </div>

          <BasicSeparator className="sw:mt-3 sw:mb-1" />

          <div className="sw:flex sw:gap-2 sw:flex-nowrap sw:items-center sw:justify-between">
            <IssueActionsBar
              additionalIssueActions={additionalIssueActions}
              currentPopup={currentPopup}
              isSelected={selected}
              isShortcutEnabled={isShortcutEnabled}
              issue={issue}
              onAssign={onAssign}
              onChange={onChange}
              togglePopup={togglePopup}
            />
            <IssueMetaBar issue={issue} />
          </div>
        </div>
      </section>
    </IssueItem>
  );
}

const IssueItem = styled.li`
  background-color: ${cssVar('color-surface-default')};
  outline: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
  outline-offset: -1px;

  &.selected {
    outline: ${cssVar('focus-border-width-default')} solid ${cssVar('color-border-accent-default')};
    outline-offset: -2px;
  }
`;
