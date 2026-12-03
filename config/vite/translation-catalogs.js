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

import { basename, extname } from 'node:path';

// Source catalogs are eager, independent cache boundaries in both products.
export const translationCatalogGroups = [
  {
    name: (id) => {
      const catalog = basename(id, extname(id));
      const sharedPath =
        /(?:^|[/\\])(private[/\\])?libs[/\\]shared[/\\]src[/\\]l10n[/\\]messages[/\\]/;
      const shared = sharedPath.exec(id);
      if (!shared) {
        return `messages-${catalog}`;
      }

      const scope = shared[1] ? 'private-shared' : 'shared';
      return `messages-${scope}-${catalog}`;
    },
    test: /[/\\]l10n[/\\](?:messages|default)[/\\][^/\\]+\.json$/,
  },
];
