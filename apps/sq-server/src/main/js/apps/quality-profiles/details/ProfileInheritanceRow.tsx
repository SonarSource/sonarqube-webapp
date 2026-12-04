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

import { useIntl, FormattedMessage } from 'react-intl';
import classNames from 'classnames';
import { ContentCell, DiscreetLink, TableRow } from '~design-system';
import { QualityProfileNewBadge } from '~shared/components/quality-profiles/QualityProfileNewBadge';
import { addons } from '~sq-server-addons/index';
import { useAvailableFeatures } from '~sq-server-commons/context/available-features/withAvailableFeatures';

import { QUALITY_PROFILE_SONAR_AGENTIC_AI } from '~sq-server-commons/helpers/quality-profiles';
import { getRulesUrl } from '~sq-server-commons/helpers/urls';
import { Feature } from '~sq-server-commons/types/features';
import { ProfileInheritanceDetails } from '~sq-server-commons/types/types';
import BuiltInQualityProfileBadge from '../components/BuiltInQualityProfileBadge';
import ProfileLink from '../components/ProfileLink';

const INDENT_PIXELS = 25;

interface Props {
  className?: string;
  depth: number;
  displayLink?: boolean;
  language: string;
  profile: ProfileInheritanceDetails;
  type?: string;
}

export default function ProfileInheritanceRow(props: Readonly<Props>) {
  const { formatMessage } = useIntl();

  const { className, depth, language, profile, displayLink = true, type = 'current' } = props;
  const { hasFeature } = useAvailableFeatures();
  const activeRulesUrl = getRulesUrl({ qprofile: profile.key, activation: 'true' });
  const inactiveRulesUrl = getRulesUrl({ qprofile: profile.key, activation: 'false' });
  const overridingRulesUrl = getRulesUrl({
    activation: 'true',
    qprofile: profile.key,
    inheritance: 'OVERRIDES',
  });
  const offset = INDENT_PIXELS * depth;

  return (
    <TableRow className={classNames(`it__quality-profiles__inheritance-${type}`, className)}>
      <ContentCell>
        <div className="sw:flex sw:items-center sw:gap-2" style={{ paddingLeft: offset }}>
          {displayLink ? (
            <ProfileLink language={language} name={profile.name}>
              {profile.name}
            </ProfileLink>
          ) : (
            <span>{profile.name}</span>
          )}
          {profile.name === QUALITY_PROFILE_SONAR_AGENTIC_AI && profile.isBuiltIn && (
            <QualityProfileNewBadge />
          )}
          {profile.isBuiltIn && <BuiltInQualityProfileBadge />}
          {addons.aica && hasFeature(Feature.AiCodeAssurance) && (
            <addons.aica.ProfileRecommendedForAiIcon profile={profile} />
          )}
        </div>
      </ContentCell>

      <ContentCell>
        {profile.activeRuleCount > 0 ? (
          <DiscreetLink to={activeRulesUrl}>
            <FormattedMessage
              id="quality_profile.x_active_rules"
              ignoreTag
              values={{ 0: String(profile.activeRuleCount) }}
            />
          </DiscreetLink>
        ) : (
          formatMessage(
            { id: 'quality_profile.x_active_rules' },
            { 0: String(0) },
            { ignoreTag: true },
          )
        )}
      </ContentCell>

      <ContentCell>
        {profile.inactiveRuleCount > 0 ? (
          <DiscreetLink to={inactiveRulesUrl}>
            <FormattedMessage
              id="quality_profile.x_inactive_rules"
              ignoreTag
              values={{ 0: String(profile.inactiveRuleCount ?? 0) }}
            />
          </DiscreetLink>
        ) : (
          formatMessage(
            { id: 'quality_profile.x_inactive_rules' },
            { 0: String(0) },
            { ignoreTag: true },
          )
        )}
      </ContentCell>

      <ContentCell>
        {profile.overridingRuleCount != null && profile.overridingRuleCount > 0 ? (
          <DiscreetLink to={overridingRulesUrl}>
            <FormattedMessage
              id="quality_profiles.x_overridden_rules"
              ignoreTag
              values={{ 0: String(profile.overridingRuleCount) }}
            />
          </DiscreetLink>
        ) : (
          formatMessage(
            { id: 'quality_profiles.x_overridden_rules' },
            { 0: String(0) },
            { ignoreTag: true },
          )
        )}
      </ContentCell>
    </TableRow>
  );
}
