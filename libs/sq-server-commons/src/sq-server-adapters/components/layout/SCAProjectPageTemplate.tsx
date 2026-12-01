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

import { BreadcrumbsProps, PageGridProps } from '@sonarsource/echoes-react';
import { forwardRef, PropsWithChildren, ReactNode } from 'react';
import { To } from 'react-router';
import { ProjectPageTemplate } from '~shared/components/pages/ProjectPageTemplate';

interface Props extends PropsWithChildren {
  actions?: ReactNode;
  asideLeft?: ReactNode;
  breadcrumbs?: BreadcrumbsProps['items'];
  description?: ReactNode;
  disableBranchSelector?: boolean;
  header?: ReactNode;
  metadata?: ReactNode;
  overrideBranchSelectorPath?: To;
  pageClassName?: string;
  title: string;
  /** Extra content rendered alongside the page title, e.g. a BetaBadge. */
  titleSuffix?: ReactNode;
  width?: PageGridProps['width'];
}

export const SCAProjectPageTemplate = forwardRef<HTMLDivElement, Props>((props, ref) => {
  const { children, titleSuffix, width = 'default', ...templateProps } = props;

  return (
    <ProjectPageTemplate {...templateProps} extraTitleSuffix={titleSuffix} ref={ref} width={width}>
      {children}
    </ProjectPageTemplate>
  );
});

SCAProjectPageTemplate.displayName = 'SCAProjectPageTemplate';
