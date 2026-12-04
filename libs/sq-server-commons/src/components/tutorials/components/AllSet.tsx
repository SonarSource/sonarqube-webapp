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

import { FormattedMessage } from 'react-intl';
import styled from '@emotion/styled';
import { animated, config, useSpring } from '@react-spring/web';
import { Heading, IconCheck } from '@sonarsource/echoes-react';
import * as React from 'react';
import { useIntersectionObserver } from '~shared/hooks/useIntersectionObserver';
import withAvailableFeatures, {
  WithAvailableFeaturesProps,
} from '../../../context/available-features/withAvailableFeatures';
import { FlagVisual } from '../../../design-system';
import { AlmKeys } from '../../../types/alm-settings';
import { Feature } from '../../../types/features';

interface AllSetProps extends WithAvailableFeaturesProps {
  alm: AlmKeys;
  willRefreshAutomatically?: boolean;
}

function AllSet(props: Readonly<AllSetProps>) {
  const outroRef = React.useRef<HTMLDivElement>(null);
  const { alm, willRefreshAutomatically } = props;
  const branchSupportEnabled = props.hasFeature(Feature.BranchSupport);

  const intersectionEntry = useIntersectionObserver(outroRef, {
    freezeOnceVisible: true,
  });

  const outroAnimation = useSpring({
    from: { top: '200px' },
    to: intersectionEntry?.isIntersecting ? { top: '0px' } : { top: '200px' },
    config: config.wobbly,
  });

  return (
    <animated.div
      className="sw:flex sw:flex-col sw:items-center sw:relative"
      ref={outroRef}
      style={outroAnimation}
    >
      <FlagVisual />
      <Heading as="h2" className="sw:mt-3 sw:mb-12">
        <FormattedMessage id="onboarding.tutorial.ci_outro.done" />
      </Heading>
      <MessageContainer>
        <p className="sw:typo-default sw:mb-4">
          <FormattedMessage id="onboarding.tutorial.ci_outro.refresh_text" />
        </p>
        <ul className="sw:mb-6">
          <li className="sw:mb-4 sw:flex">
            <IconCheck className="sw:mr-2 sw:pt-25" />
            {branchSupportEnabled ? (
              <FormattedMessage id={['onboarding.tutorial.ci_outro.commit.why', alm].join('.')} />
            ) : (
              <FormattedMessage id="onboarding.tutorial.ci_outro.commit.why.no_branches" />
            )}
          </li>
          {willRefreshAutomatically && (
            <li className="sw:mb-4 sw:flex">
              <IconCheck className="sw:mr-2 sw:pt-25" />
              <FormattedMessage id="onboarding.tutorial.ci_outro.refresh.why" />
            </li>
          )}
        </ul>
      </MessageContainer>
    </animated.div>
  );
}

const MessageContainer = styled.div`
  width: 840px;
`;

export default withAvailableFeatures(AllSet);
