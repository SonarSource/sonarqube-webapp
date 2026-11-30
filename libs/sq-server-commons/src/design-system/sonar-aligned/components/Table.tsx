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
import { cssVar } from '@sonarsource/echoes-react';
import classNames from 'classnames';
import { isNumber, times } from 'lodash';
import { ComponentProps, ReactNode, createContext, useContext } from 'react';
import { FCProps } from '../../../types/misc';

interface TableBaseProps extends ComponentProps<'table'> {
  caption?: ReactNode;
  header?: ReactNode;
  noHeaderTopBorder?: boolean;
  noSidePadding?: boolean;
  withRoundedBorder?: boolean;
}

interface ColumnWidthsProps extends TableBaseProps {
  columnCount: number;
  columnWidths?: Array<number | string>;
  gridTemplate?: never;
}

interface GridTemplateProps extends TableBaseProps {
  columnCount?: never;
  columnWidths?: never;
  gridTemplate: string;
}

/**
 * @deprecated Use TableProps from Echoes instead.
 */
export type TableProps = ColumnWidthsProps | GridTemplateProps;

/**
 * @deprecated Use Table from Echoes instead.
 */
export function Table(props: Readonly<TableProps>) {
  const { columnCount, gridTemplate } = props;
  const {
    className,
    columnWidths,
    header,
    caption,
    children,
    noHeaderTopBorder,
    noSidePadding,
    withRoundedBorder,
    ...rest
  } = props;

  return (
    <StyledTable
      className={classNames(
        {
          'no-header-top-border': noHeaderTopBorder,
          'no-side-padding': noSidePadding,
          'with-rounded-border': withRoundedBorder,
          'with-grid-template': gridTemplate !== undefined,
        },
        className,
      )}
      {...rest}
    >
      {isNumber(columnCount) && (
        <colgroup>
          {times(columnCount, (i) => (
            <col key={i} width={columnWidths?.[i] ?? 'auto'} />
          ))}
        </colgroup>
      )}

      {caption && (
        <caption>
          <div className="sw:py-4 sw:text-middle sw:flex sw:justify-center sw:typo-semibold">
            {caption}
          </div>
        </caption>
      )}

      {header && (
        <thead>
          <CellTypeContext.Provider value="th">{header}</CellTypeContext.Provider>
        </thead>
      )}

      <tbody>{children}</tbody>
    </StyledTable>
  );
}

/**
 * @deprecated Migrate the containing table to Table from Echoes instead.
 * Preserve any required grouping or spacing in the migrated table layout.
 */
export const TableSeparator = styled.tr`
  height: ${cssVar('dimension-height-400', '1rem')};
  border-top: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
`;

/**
 * @deprecated Use Table.Row from Echoes instead.
 */
export const TableRow = styled.tr`
  td,
  th {
    border-top: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
  }

  .no-header-top-border & th {
    border-top-width: 0px;
  }

  td:first-of-type,
  th:first-of-type,
  td:last-child,
  th:last-child {
    border-right: ${cssVar('border-width-default')} solid ${cssVar('color-border-none')};
    border-left: ${cssVar('border-width-default')} solid ${cssVar('color-border-none')};
  }

  .no-side-padding & {
    td:first-of-type,
    th:first-of-type {
      padding-left: 0;
    }

    td:last-child,
    th:last-child {
      padding-right: 0;
    }
  }

  &:last-child > td {
    border-bottom: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
  }
`;

interface TableRowInteractiveProps extends FCProps<typeof TableRow> {
  selected?: boolean;
}

function TableRowInteractiveBase({
  className,
  children,
  selected,
  ...props
}: Readonly<TableRowInteractiveProps>) {
  return (
    <TableRow aria-selected={selected} className={classNames(className, { selected })} {...props}>
      {children}
    </TableRow>
  );
}

/**
 * @deprecated Use Table.Row from Echoes with its selected prop instead.
 * Preserve aria-selected and any scroll-to-selection behavior when migrating.
 */
export const TableRowInteractive = styled(TableRowInteractiveBase)`
  &:hover > td,
  &.selected > td,
  &.selected > th,
  th.selected,
  td.selected {
    background: ${cssVar('color-surface-hover')};
  }

  &.selected > td:first-of-type,
  &.selected > th:first-of-type,
  th.selected:first-of-type,
  td.selected:first-of-type {
    border-left: ${cssVar('border-width-default')} solid
      ${cssVar('color-background-selected-weak-default')};
  }

  &.selected > td,
  &.selected > th,
  th.selected,
  td.selected {
    border-top: ${cssVar('border-width-default')} solid
      ${cssVar('color-background-selected-weak-default')};
    border-bottom: ${cssVar('border-width-default')} solid
      ${cssVar('color-background-selected-weak-default')};
  }

  &.selected > td:last-child,
  &.selected > th:last-child,
  th.selected:last-child,
  td.selected:last-child {
    border-right: ${cssVar('border-width-default')} solid
      ${cssVar('color-background-selected-weak-default')};
  }

  &.selected + &:not(.selected) > td {
    border-top: none;
  }
`;

const CellTypeContext = createContext<'th' | 'td'>('td');
type CellComponentProps = ComponentProps<'th' | 'td'>;

/**
 * @deprecated Use Table.Cell, Table.ColumnHeaderCell or Table.RowHeaderCell from Echoes instead.
 */
export function CellComponent(props: CellComponentProps) {
  const containerType = useContext(CellTypeContext);
  return <CellComponentStyled as={containerType} {...props} />;
}

/**
 * @deprecated Use Table.CellText from Echoes for body text or Table.Cell for custom body content.
 * Use Table.ColumnHeaderCell or Table.RowHeaderCell from Echoes for header cells.
 */
export function ContentCell({
  children,
  cellClassName,
  className,
  ...props
}: CellComponentProps & { cellClassName?: string }) {
  return (
    <CellComponent className={cellClassName} {...props}>
      <div
        className={classNames('sw:text-left sw:justify-start sw:flex sw:items-center', className)}
      >
        {children}
      </div>
    </CellComponent>
  );
}

/**
 * @deprecated Use Table.CellNumber from Echoes for numeric body content.
 * Use Table.ColumnHeaderCell from Echoes for header cells.
 */
export function NumericalCell({ children, ...props }: CellComponentProps) {
  return (
    <CellComponent {...props}>
      <div className="sw:text-right sw:justify-end sw:flex sw:items-center">{children}</div>
    </CellComponent>
  );
}

/**
 * @deprecated Use Table.CellLink from Echoes for links or Table.Cell for custom body content.
 * Use Table.ColumnHeaderCell from Echoes for header cells.
 */
export function RatingCell({ children, ...props }: CellComponentProps) {
  return (
    <CellComponent {...props}>
      <div className="sw:text-right sw:justify-end sw:flex sw:items-center">{children}</div>
    </CellComponent>
  );
}

/**
 * @deprecated Use Table.CellButton or Table.CellButtonIcon from Echoes for body actions.
 * Use Table.Cell for custom body content or Table.ColumnHeaderCell for header cells.
 */
export function ActionCell({ children, ...props }: CellComponentProps) {
  return (
    <CellComponent {...props}>
      <div className="sw:text-right sw:justify-end sw:flex sw:items-center">{children}</div>
    </CellComponent>
  );
}

/**
 * @deprecated Use Table.CellCheckbox from Echoes for body cells.
 * Use Table.ColumnHeaderCellCheckbox from Echoes for header cells.
 */
export function CheckboxCell({ children, ...props }: CellComponentProps) {
  return (
    <CellComponent {...props}>
      <div className="sw:text-center sw:justify-center sw:flex sw:items-center">{children}</div>
    </CellComponent>
  );
}

const StyledTable = styled.table<{ gridTemplate?: string }>`
  width: 100%;
  border-collapse: collapse;

  &.with-grid-template {
    display: grid;
    grid-template-columns: ${(props) => props.gridTemplate};
    thead,
    tbody,
    tr {
      display: contents;
    }
  }

  &.with-rounded-border {
    border-collapse: separate;
    border: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
    border-radius: ${cssVar('border-radius-200', '0.25rem')};

    th:first-of-type {
      border-top-left-radius: ${cssVar('border-radius-200', '0.25rem')};
    }
    th:last-of-type {
      border-top-right-radius: ${cssVar('border-radius-200', '0.25rem')};
    }

    tr:last-child > td {
      border-bottom: none;
    }
  }
`;

const CellComponentStyled = styled.td`
  color: ${cssVar('color-text-default')};
  align-items: center;
  font: ${cssVar('typography-text-default-regular')};
  padding-left: ${cssVar('dimension-space-100', '0.5rem')};
  padding-right: ${cssVar('dimension-space-100', '0.5rem')};
  padding-top: ${cssVar('dimension-space-200', '1rem')};
  padding-bottom: ${cssVar('dimension-space-200', '1rem')};
  vertical-align: middle;

  thead > tr > & {
    color: ${cssVar('color-text-strong')};

    font: ${cssVar('typography-text-default-semi-bold')};
  }
`;
