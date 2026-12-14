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

import { act } from '@testing-library/react';
import { ComponentProps, createRef } from 'react';
import { renderWithContext } from '../../../helpers/test-utils';
import { byRole, byTestId, byText } from '../../../helpers/testSelector';
import {
  CodeAttribute,
  CodeAttributeCategory,
  SoftwareImpactSeverity,
  SoftwareQuality,
} from '../../../types/clean-code-taxonomy';
import { IssueMetadata } from '../IssueMetadata';
import { IssuePopupContext, IssuePopupName, IssuePopupProvider } from '../IssuePopupContext';

jest.mock('../../intl/DateFromNow');

const baseIssue = {
  cleanCodeAttributeCategory: CodeAttributeCategory.Intentional,
  creationDate: '2023-01-01T00:00:00+0000',
  key: 'issue-key',
};

describe('assignee', () => {
  it('always renders the assignee label', () => {
    setupWithProps();

    expect(byText('issue.details.assignee').get()).toBeInTheDocument();
  });

  it('renders "unassigned" when issue has no assignee', () => {
    setupWithProps();

    expect(byText('unassigned').get()).toBeInTheDocument();
  });

  it('renders the assignee name when issue has an active assignee', () => {
    setupWithProps({
      issue: { ...baseIssue, assigneeActive: true, assigneeName: 'John Doe' },
    });

    expect(byText('John Doe').get()).toBeInTheDocument();
  });

  it('renders the provided dropdown when canAssign is true', () => {
    const renderDropdown = jest.fn(() => <button type="button">Assign user</button>);

    setupWithProps({
      assign: { canAssign: true, isSelected: false, onAssign: jest.fn(), renderDropdown },
    });

    expect(renderDropdown).toHaveBeenCalled();
    expect(byRole('button', { name: 'Assign user' }).get()).toBeInTheDocument();
  });
});

describe('status', () => {
  it('renders the provided status content', () => {
    setupWithProps({ status: <span>Read-only status</span> });

    expect(byText('Read-only status').get()).toBeInTheDocument();
  });
});

describe('code attribute', () => {
  it('renders only the category when no attribute is given', () => {
    setupWithProps();

    expect(
      byText(`cct.clean_code_attribute_category.${CodeAttributeCategory.Intentional}`).get(),
    ).toBeInTheDocument();
    expect(
      byText(`cct.clean_code_attribute.${CodeAttribute.Conventional}`, { exact: false }).query(),
    ).not.toBeInTheDocument();
  });

  it('renders both category and attribute when an attribute is given', () => {
    setupWithProps({
      issue: {
        ...baseIssue,
        cleanCodeAttribute: CodeAttribute.Conventional,
        cleanCodeAttributeCategory: CodeAttributeCategory.Adaptable,
      },
    });

    expect(
      byText(`cct.clean_code_attribute_category.${CodeAttributeCategory.Adaptable}`, {
        exact: false,
      }).get(),
    ).toBeInTheDocument();
    expect(
      byText(`cct.clean_code_attribute.${CodeAttribute.Conventional}`, { exact: false }).get(),
    ).toBeInTheDocument();
  });
});

describe('code variants', () => {
  it('renders a Variants section with each variant', () => {
    setupWithProps({ issue: { ...baseIssue, codeVariants: ['variant-a', 'variant-b'] } });

    expect(byText('issue.details.variants').get()).toBeInTheDocument();
    expect(byText('variant-a').get()).toBeInTheDocument();
    expect(byText('variant-b').get()).toBeInTheDocument();
    expect(byText('issue.details.properties').query()).not.toBeInTheDocument();
  });

  it('does not render the Variants section when the issue has no variants', () => {
    setupWithProps({ issue: { ...baseIssue, codeVariants: [] } });

    expect(byText('issue.details.variants').query()).not.toBeInTheDocument();
  });
});

describe('tags', () => {
  it('renders tags from the issue', () => {
    setupWithProps({ issue: { ...baseIssue, tags: ['my-tag'] } });

    expect(byText('my-tag').get()).toBeInTheDocument();
  });
});

describe('line affected', () => {
  it('renders when line is defined', () => {
    setupWithProps({ line: 42 });

    expect(byText('issue.line_affected').get()).toBeInTheDocument();
    expect(byText('issue.ncloc_x.short.42').get()).toBeInTheDocument();
  });

  it('does not render when line is absent', () => {
    setupWithProps();

    expect(byText('issue.line_affected').query()).not.toBeInTheDocument();
  });
});

describe('effort', () => {
  it('renders when effort is defined', () => {
    setupWithProps({ issue: { ...baseIssue, effort: '5min' } });

    expect(byText('issue.effort').get()).toBeInTheDocument();
    expect(byText('5 min', { exact: false }).get()).toBeInTheDocument();
  });

  it('does not render when effort is absent', () => {
    setupWithProps();

    expect(byText('issue.effort').query()).not.toBeInTheDocument();
  });
});

describe('introduced', () => {
  it('always renders the creation date', () => {
    setupWithProps();

    expect(byText('issue.introduced').get()).toBeInTheDocument();
    expect(byText(baseIssue.creationDate).get()).toBeInTheDocument();
  });
});

describe('software impacts', () => {
  it('renders section label and pills when impacts are present', () => {
    setupWithProps({
      issue: {
        ...baseIssue,
        impacts: [
          { softwareQuality: SoftwareQuality.Security, severity: SoftwareImpactSeverity.High },
        ],
      },
    });

    expect(byText('issue.details.software_quality_impacts').get()).toBeInTheDocument();
    expect(
      byRole('button', {
        name: 'software_impact.button.severity_impact.HIGH.software_quality.SECURITY',
      }).get(),
    ).toBeInTheDocument();
  });

  it('does not render when impacts are absent', () => {
    setupWithProps();

    expect(byText('issue.details.software_quality_impacts').query()).not.toBeInTheDocument();
  });

  it('does not render when impacts array is empty', () => {
    setupWithProps({ issue: { ...baseIssue, impacts: [] } });

    expect(byText('issue.details.software_quality_impacts').query()).not.toBeInTheDocument();
  });
});

describe('sticky sidebar position', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sticks the sidebar below the header when it fits the viewport', () => {
    setupWithProps();

    expect(byRole('complementary').get()).toHaveClass('sw:sticky');
  });

  it('does not stick the sidebar when it would not fit the viewport', () => {
    mockObservedHeight(window.innerHeight + 1);

    setupWithProps();

    expect(byRole('complementary').get()).not.toHaveClass('sw:sticky');
  });

  it('does not stick the sidebar when it only fits without the expanded header', () => {
    mockObservedHeight(window.innerHeight - 100, 2);
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 300 } as DOMRect);

    renderWithHeader('sticky');

    expect(byRole('complementary').get()).not.toHaveClass('sw:sticky');
  });

  it('accounts for the header’s collapsed height rather than its expanded height', () => {
    mockObservedHeight(window.innerHeight - 100, 2);
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ height: 300 } as DOMRect);

    renderWithHeader('collapse');

    expect(byRole('complementary').get()).toHaveClass('sw:sticky');
  });
});

describe('tags popup coordinated via IssuePopupContext (as wired by IssueTabViewer)', () => {
  const overlay = <div data-testid="mock-overlay">option</div>;

  function renderWithPopupContext() {
    return renderWithContext(
      <IssuePopupProvider>
        <IssuePopupContext.Consumer>
          {(popupContext) => (
            <IssueMetadata
              assign={{ ...defaultAssign, isSelected: true }}
              headerRef={createRef()}
              issue={baseIssue}
              status={<button type="button">Status select</button>}
              tags={{
                canSetTags: true,
                isOpen: popupContext?.currentPopup === IssuePopupName.EditTags,
                overlay,
                selectedIssueKey: baseIssue.key,
                togglePopup: popupContext?.togglePopup,
              }}
            />
          )}
        </IssuePopupContext.Consumer>
      </IssuePopupProvider>,
    );
  }

  function fireKeyDown(key: string) {
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });
  }

  it('opens the tags popup when the "t" shortcut is pressed', () => {
    renderWithPopupContext();

    expect(byTestId('mock-overlay').query()).not.toBeInTheDocument();

    fireKeyDown('t');

    expect(byTestId('mock-overlay').get()).toBeVisible();
  });
});

const defaultAssign = {
  canAssign: false,
  isSelected: false,
  onAssign: jest.fn(),
  renderDropdown: jest.fn(),
};

const defaultTags = {};

/** Makes the next `count` ResizeObserver instances report the given content height. */
function mockObservedHeight(height: number, count = 1) {
  const observer = { observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() };

  for (let i = 0; i < count; i++) {
    jest.spyOn(global, 'ResizeObserver').mockImplementationOnce((callback) => {
      callback([{ contentRect: { height, width: 100 } } as ResizeObserverEntry], observer);

      return observer;
    });
  }
}

function renderWithHeader(scrollBehavior: string) {
  const headerRef = createRef<HTMLDivElement>();

  return renderWithContext(
    <>
      <div data-scroll-behavior={scrollBehavior} ref={headerRef} />
      <IssueMetadata
        assign={defaultAssign}
        headerRef={headerRef}
        issue={baseIssue}
        status={<button type="button">Status select</button>}
        tags={defaultTags}
      />
    </>,
  );
}

function setupWithProps(props: Partial<ComponentProps<typeof IssueMetadata>> = {}) {
  return renderWithContext(
    <IssueMetadata
      assign={defaultAssign}
      headerRef={createRef()}
      issue={baseIssue}
      status={<button type="button">Status select</button>}
      tags={defaultTags}
      {...props}
    />,
  );
}
