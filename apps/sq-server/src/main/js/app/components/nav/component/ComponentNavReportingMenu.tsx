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

import { IconReports, Layout } from '@sonarsource/echoes-react';
import { FormattedMessage } from 'react-intl';
import { useIsEnterpriseTier } from '~adapters/helpers/plan';
import {
  QUALITY_GATE_HISTORY_NEW_BADGE_EXPIRATION_DATE,
  QUALITY_GATE_HISTORY_ROUTE_NAME,
} from '~feature-quality-gate-history/constants';
import { NewBadge } from '~shared/components/badges/NewBadge';
import { getBranchLikeQuery, isMainBranch } from '~shared/helpers/branch-like';
import { isProject } from '~shared/helpers/component';
import { isDefined } from '~shared/helpers/types';
import { addons } from '~sq-server-addons/index';
import { useAvailableFeatures } from '~sq-server-commons/context/available-features/withAvailableFeatures';
import { getActivityUrl } from '~sq-server-commons/helpers/urls';
import { BranchLike } from '~sq-server-commons/types/branch-like';
import { Feature } from '~sq-server-commons/types/features';
import { Component } from '~sq-server-commons/types/types';

interface Props {
  branchLike?: BranchLike;
  component: Component;
}

export function ComponentNavReportingMenu(props: Readonly<Props>) {
  const { branchLike, component } = props;

  const branchParameters = getBranchLikeQuery(branchLike);
  const search = new URLSearchParams({ id: component.key, ...branchParameters }).toString();

  const isEnterprise = useIsEnterpriseTier();
  const { hasFeature } = useAvailableFeatures();
  const showCryptoPosture =
    isProject(component.qualifier) && hasFeature(Feature.Cbom) && isDefined(addons.cbom);

  return (
    <Layout.SidebarNavigation.AccordionItem
      Icon={IconReports}
      label={<FormattedMessage id="navigation.project.group.reporting" />}
    >
      {isEnterprise && isDefined(addons.securityReports) && (
        <Layout.SidebarNavigation.AccordionItem.Item
          to={{
            pathname: '/project/security-reports',
            search,
          }}
        >
          <FormattedMessage id="layout.security_reports" />
        </Layout.SidebarNavigation.AccordionItem.Item>
      )}

      {showCryptoPosture && addons.cbom && (
        <addons.cbom.ProjectCryptoPostureMenuItem componentKey={component.key} />
      )}

      <Layout.SidebarNavigation.AccordionItem.Item
        to={{
          pathname: '/component_measures',
          search,
        }}
      >
        <FormattedMessage id="layout.measures" />
      </Layout.SidebarNavigation.AccordionItem.Item>

      <Layout.SidebarNavigation.AccordionItem.Item to={getActivityUrl(component.key, branchLike)}>
        <FormattedMessage id="project_activity.page" />
      </Layout.SidebarNavigation.AccordionItem.Item>

      {isProject(component.qualifier) && isMainBranch(branchLike) && (
        <Layout.SidebarNavigation.AccordionItem.Item
          suffix={<NewBadge expirationDate={QUALITY_GATE_HISTORY_NEW_BADGE_EXPIRATION_DATE} />}
          to={{
            pathname: `/${QUALITY_GATE_HISTORY_ROUTE_NAME}`,
            search,
          }}
        >
          <FormattedMessage id="layout.quality_gate_history" />
        </Layout.SidebarNavigation.AccordionItem.Item>
      )}
    </Layout.SidebarNavigation.AccordionItem>
  );
}
