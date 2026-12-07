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

import { Layout, Link } from '@sonarsource/echoes-react';
import { useContext } from 'react';
import { FormattedMessage } from 'react-intl';
import { GROUP_NOTIFICATION_CHANNEL } from '~shared/components/group-notifications/constants';
import { SECURITY_ALERT_BANNER_RECENCY_MS } from '~shared/helpers/security-alerts';
import { getSecurityAlertsUrl } from '~shared/helpers/security-alerts-urls';
import { useNewestSecurityAlertQuery } from '~shared/queries/security-alerts';
import { SecurityAlertSortField, SortDirection } from '~shared/types/security-alert';
import { CurrentUserContext } from '~sq-server-commons/context/current-user/CurrentUserContext';
import { useMyGroupSubscriptionsQuery } from '~sq-server-commons/queries/group-notifications';
import { useFlag } from '~sq-server-commons/sq-server-adapters/helpers/feature-flags';
import { NotificationGroupType } from '~sq-server-commons/types/notifications';

export function SecurityAlertBanner() {
  const { currentUser } = useContext(CurrentUserContext);
  const scaEnableGroupNotificationSubscriptions = useFlag(
    'scaEnableGroupNotificationSubscriptions',
  );

  const { data: subscriptions } = useMyGroupSubscriptionsQuery({
    enabled: scaEnableGroupNotificationSubscriptions && currentUser.isLoggedIn,
  });

  const receivesAlerts =
    scaEnableGroupNotificationSubscriptions &&
    currentUser.isLoggedIn &&
    (subscriptions?.groupSubscriptions ?? []).some(
      (s) =>
        s.notificationType === NotificationGroupType.SecurityAlertRaised &&
        s.channelKey === GROUP_NOTIFICATION_CHANNEL.Banner,
    );

  const { data } = useNewestSecurityAlertQuery(undefined, { enabled: receivesAlerts });
  const alert = data?.securityAlerts[0];

  const isNewWithinPastWeek =
    !!alert &&
    Date.now() - new Date(alert.firstDetectedAt).getTime() <= SECURITY_ALERT_BANNER_RECENCY_MS;

  if (!receivesAlerts || !isNewWithinPastWeek) {
    return null;
  }

  return (
    <Layout.Banner variety="danger">
      <FormattedMessage
        id="security_alerts.security_alert_banner.message"
        values={{
          link: (text) => (
            <Link
              to={getSecurityAlertsUrl(
                undefined,
                `sort=${SecurityAlertSortField.FIRST_DETECTED_AT}&direction=${SortDirection.DESC}`,
              )}
            >
              {text}
            </Link>
          ),
        }}
      />
    </Layout.Banner>
  );
}
