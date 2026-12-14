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

import { BreadcrumbsProps } from '@sonarsource/echoes-react';
import { PropsWithChildren } from 'react';
import { GlobalPageTemplate } from '../../../components/ui/GlobalPageTemplate';

interface Props extends PropsWithChildren {
  breadcrumbs?: BreadcrumbsProps['items'];
  title: string;
}

/**
 * Page template of the organization-level architecture pages: an organization page on SonarQube
 * Cloud, a global page on SonarQube Server. The architecture container provides the content grid.
 */
export function ArchitectureOrgPageTemplate({ breadcrumbs, children, title }: Readonly<Props>) {
  return (
    <GlobalPageTemplate breadcrumbs={breadcrumbs} title={title}>
      {children}
    </GlobalPageTemplate>
  );
}
