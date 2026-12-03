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

/**
 *
 * Run this to generate a `.properties` file with all the translation keys for this
 * version of the product.
 *
 * Usage:
 *     node scripts/generate-translation-keys.js [path/to/file.properties]
 *   or:
 *     yarn generate-translation-keys [path/to/file.properties]
 *
 */

import { closeSync, constants, openSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';

if (import.meta.main) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

async function main() {
  const outFile = process.argv[2];
  if (!outFile) {
    console.log(`
Run this to generate a '.properties' file with all the translation keys for this version of the product.

  The output file must be inside the working directory.

  Usage:
      node scripts/generate-translation-keys.js [path/to/file.properties]
    or:
      yarn generate-translation-keys [path/to/file.properties]
`);
    return;
  }

  const workingDirectory = realpathSync(process.cwd());
  const outputPath = join(realpathSync(dirname(outFile)), basename(outFile));
  const allowedPrefix = workingDirectory.endsWith(sep) ? workingDirectory : workingDirectory + sep;
  if (outputPath === workingDirectory || !outputPath.startsWith(allowedPrefix)) {
    throw new Error('The output file must be inside the working directory.');
  }

  const { loadServerMessages } = await import('../../../config/l10n/node-catalog-imports.mjs');
  const properties = generateProperties(await loadServerMessages());
  console.log(`writing to ${outFile}`);
  const fd = openSync(
    outputPath,
    constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW,
  );
  try {
    writeFileSync(fd, properties);
  } finally {
    closeSync(fd);
  }
}

export function generateProperties(messages) {
  return Object.entries(messages)
    .map(([key, message]) => {
      const value = message
        .replaceAll('\\', String.raw`\\`)
        .replaceAll('\r', String.raw`\r`)
        .replaceAll('\n', String.raw`\n`)
        .replaceAll('\t', String.raw`\t`);
      return `${key}=${value}\n`;
    })
    .join('');
}
