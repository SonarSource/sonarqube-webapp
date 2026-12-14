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

import { Spinner } from '@sonarsource/echoes-react';
import { useEffect, useRef } from 'react';
import { getStateCallbackRedirectTo } from '~adapters/helpers/state-callback-handler';
import { useLocation, useRouter } from './hoc/withRouter';

export default function StateCallbackHandler() {
  const location = useLocation();
  const { replace } = useRouter();
  const handledSearch = useRef<string>(undefined);

  useEffect(() => {
    if (handledSearch.current !== location.search) {
      handledSearch.current = location.search;
      replace(getStateCallbackRedirectTo(new URLSearchParams(location.search)));
    }
  }, [location.search, replace]);

  return <Spinner />;
}
