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

import { getIntl } from '../../../helpers/l10nBundle';
import { FormattedMessage } from 'react-intl';
import { cssVar, Spinner } from '@sonarsource/echoes-react';
import { findLastIndex, keyBy } from 'lodash';
import * as React from 'react';
import { throwGlobalError } from '~adapters/helpers/error';
import { getSources } from '~shared/api/sources';
import { useIssueHeaderRef } from '~shared/components/issues/IssueHeaderRefContext';
import { useStickyBelowHeader } from '~shared/components/issues/useStickyBelowHeader';
import {
  STICKY_FILE_HEADER_HEIGHT_VAR,
  useStickyElementScrollPadding,
} from '~shared/components/issues/useStickyScrollPadding';
import { getBranchLikeQuery } from '~shared/helpers/branch-like';
import { isFile } from '~shared/helpers/component';
import { HttpStatus } from '~shared/types/request';
import { getComponentForSourceViewer, getDuplications } from '../../../api/components';
import { getIssueFlowSnippets } from '../../../api/issues';
import { FlagMessage } from '../../../design-system';

import { BranchLike } from '../../../types/branch-like';
import { IssueDeprecatedStatus } from '../../../types/issues';
import {
  DuplicatedFile,
  Duplication,
  FlowLocation,
  Issue,
  SnippetsByComponent,
  SourceViewerFile,
} from '../../../types/types';
import { SourceViewerContext } from '../../SourceViewer/SourceViewerContext';
import DuplicationPopup from '../../SourceViewer/components/DuplicationPopup';
import {
  filterDuplicationBlocksByLine,
  getDuplicationBlocksForIndex,
  isDuplicationBlockInRemovedComponent,
} from '../../SourceViewer/helpers/duplications';
import {
  duplicationsByLine as getDuplicationsByLine,
  issuesByComponentAndLine,
} from '../../SourceViewer/helpers/indexing';
import { WorkspaceContext } from '../../workspace/context';
import ComponentSourceSnippetGroupViewer from './ComponentSourceSnippetGroupViewer';
import { IssueSourceViewerHeader } from './IssueSourceViewerHeader';
import { groupLocationsByComponent } from './utils';

interface Props {
  branchLike: BranchLike | undefined;
  highlightedLocationMessage?: { index: number; text: string | undefined };
  issue: Issue;
  issues: Issue[];
  locations: FlowLocation[];
  onIssueSelect: (issueKey: string) => void;
  onLocationSelect: (index: number) => void;
  selectedFlowIndex: number | undefined;
}

interface ClassProps extends Props {
  /** Offset (in px) at which the source viewer headers stick below the issue page header. */
  stickyHeaderTop: number;
  /** Receives the first source viewer header, to keep focused elements from scrolling behind it. */
  fileHeaderRef: (header: HTMLDivElement | null) => void;
}

interface State {
  components: Record<string, SnippetsByComponent>;
  duplicatedFiles?: Record<string, DuplicatedFile>;
  duplications?: Duplication[];
  duplicationsByLine: { [line: number]: number[] };
  loading: boolean;
  notAccessible: boolean;
}

class CrossComponentSourceViewerClass extends React.PureComponent<ClassProps, State> {
  mounted = false;
  state: State = {
    components: {},
    duplicationsByLine: {},
    loading: true,
    notAccessible: false,
  };

  componentDidMount() {
    this.mounted = true;
    this.fetchIssueFlowSnippets();
  }

  componentDidUpdate(prevProps: ClassProps) {
    if (prevProps.issue.key !== this.props.issue.key) {
      this.fetchIssueFlowSnippets();
    }
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  fetchDuplications = (component: string) => {
    getDuplications({
      key: component,
      ...getBranchLikeQuery(this.props.branchLike),
    }).then(
      (r) => {
        if (this.mounted) {
          this.setState({
            duplicatedFiles: r.files,
            duplications: r.duplications,
            duplicationsByLine: getDuplicationsByLine(r.duplications),
          });
        }
      },
      () => {
        /* No error hanlding here  */
      },
    );
  };

  async fetchIssueFlowSnippets() {
    const { issue, branchLike } = this.props;
    this.setState({ loading: true });

    try {
      const components =
        issue.status === IssueDeprecatedStatus.Closed ? {} : await getIssueFlowSnippets(issue.key);
      if (components[issue.component] === undefined) {
        const issueComponent = await getComponentForSourceViewer({
          // If the issue's component doesn't exist anymore (typically a deleted file), use the project
          component: issue.componentEnabled ? issue.component : issue.project,
          ...getBranchLikeQuery(branchLike),
        });
        components[issue.component] = {
          component: issueComponent,
          sources: [],
        };
        if (isFile(issueComponent.q)) {
          const sources = await getSources({
            key: issueComponent.key,
            ...getBranchLikeQuery(branchLike),
            from: 1,
            to: 10,
          }).then(({ sources }) => keyBy(sources, 'line'));
          components[issue.component].sources = sources;
        }
      }

      if (this.mounted) {
        this.setState({
          components,
          loading: false,
        });
      }
    } catch (response) {
      const rsp = response as Response;
      if (rsp.status !== HttpStatus.Forbidden) {
        throwGlobalError(response);
      }
      if (this.mounted) {
        this.setState({
          loading: false,
          notAccessible: rsp.status === HttpStatus.Forbidden,
        });
      }
    }
  }

  renderDuplicationPopup = (component: SourceViewerFile, index: number, line: number) => {
    const { duplicatedFiles, duplications } = this.state;

    if (!component || !duplicatedFiles) {
      return null;
    }

    const blocks = getDuplicationBlocksForIndex(duplications, index);

    return (
      <WorkspaceContext.Consumer>
        {({ openComponent }) => (
          <DuplicationPopup
            blocks={filterDuplicationBlocksByLine(blocks, line)}
            branchLike={this.props.branchLike}
            duplicatedFiles={duplicatedFiles}
            inRemovedComponent={isDuplicationBlockInRemovedComponent(blocks)}
            openComponent={openComponent}
            sourceViewerFile={component}
          />
        )}
      </WorkspaceContext.Consumer>
    );
  };

  render() {
    const { loading, notAccessible } = this.state;

    if (loading) {
      return (
        <div>
          <Spinner ariaLabel={getIntl().formatMessage({ id: 'code_viewer.loading' })} />
        </div>
      );
    }

    if (notAccessible) {
      return (
        <FlagMessage className="sw:mt-2" variant="warning">
          <FormattedMessage id="code_viewer.no_source_code_displayed_due_to_security" />
        </FlagMessage>
      );
    }

    const { issue, locations } = this.props;
    const { components, duplications, duplicationsByLine } = this.state;
    const issuesByComponent = issuesByComponentAndLine(this.props.issues);
    const locationsByComponent = groupLocationsByComponent(issue, locations, components);

    const lastOccurenceOfPrimaryComponent = findLastIndex(locationsByComponent, ({ component }) =>
      component ? component.key === issue.component : true,
    );

    if (components[issue.component] === undefined) {
      return null;
    }

    return (
      <>
        {locationsByComponent.map((snippetGroup, i) => {
          return (
            <SourceViewerContext.Provider
              key={`${issue.key}-${this.props.selectedFlowIndex}-${snippetGroup.component.key}-${i}`}
              value={{
                branchLike: this.props.branchLike,
                file: snippetGroup.component,
              }}
            >
              {/* The wrapper bounds the sticky header: it only sticks while its snippet group is in view */}
              <div>
                <div
                  className="sw:sticky sw:z-top-navbar"
                  data-testid="sticky-source-viewer-header"
                  ref={i === 0 ? this.props.fileHeaderRef : undefined}
                  style={{
                    background: cssVar('color-surface-canvas-default'),
                    top: this.props.stickyHeaderTop,
                  }}
                >
                  <IssueSourceViewerHeader
                    issueKey={issue.key}
                    sourceViewerFile={snippetGroup.component}
                  />
                </div>
                <ComponentSourceSnippetGroupViewer
                  branchLike={this.props.branchLike}
                  duplications={duplications}
                  duplicationsByLine={duplicationsByLine}
                  highlightedLocationMessage={this.props.highlightedLocationMessage}
                  isLastOccurenceOfPrimaryComponent={i === lastOccurenceOfPrimaryComponent}
                  issue={issue}
                  issuesByLine={issuesByComponent[snippetGroup.component.key] || {}}
                  loadDuplications={this.fetchDuplications}
                  locations={snippetGroup.locations || []}
                  onIssueSelect={this.props.onIssueSelect}
                  onLocationSelect={this.props.onLocationSelect}
                  renderDuplicationPopup={this.renderDuplicationPopup}
                  snippetGroup={snippetGroup}
                />
              </div>
            </SourceViewerContext.Provider>
          );
        })}
      </>
    );
  }
}

/** Computes the sticky offset once for all headers, since hooks can't be used in the class. */
function CrossComponentSourceViewer(props: Readonly<Props>) {
  const { top } = useStickyBelowHeader(useIssueHeaderRef());
  // The headers of the snippet groups stick one at a time and are the same height, unless a long
  // file path wraps: the first one is measured.
  const [fileHeader, setFileHeader] = React.useState<HTMLDivElement | null>(null);
  useStickyElementScrollPadding(STICKY_FILE_HEADER_HEIGHT_VAR, fileHeader);

  return (
    <CrossComponentSourceViewerClass
      {...props}
      fileHeaderRef={setFileHeader}
      stickyHeaderTop={top}
    />
  );
}

export default CrossComponentSourceViewer;
