import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Standalone localization tools load the same catalogs as Vite and Jest.
const catalogPaths = [
  ['~shared/l10n/messages/', new URL('../../libs/shared/src/l10n/messages/', import.meta.url)],
  [
    '~private-shared/l10n/messages/',
    new URL('../../private/libs/shared/src/l10n/messages/', import.meta.url),
  ],
];

const commercialCatalog = new URL(
  '../../private/libs/sq-server-addons/src/l10n.ts',
  import.meta.url,
);

export async function withCatalogImports(load) {
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      for (const [prefix, directory] of catalogPaths) {
        if (specifier.startsWith(prefix)) {
          const path = specifier.slice(prefix.length);
          return nextResolve(
            new URL(path === 'index' ? 'index.ts' : path, directory).href,
            context,
          );
        }
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    return await load();
  } finally {
    hooks.deregister();
  }
}

export function loadServerMessages({
  commercial = process.env.EDITION !== 'public' && existsSync(commercialCatalog),
} = {}) {
  return withCatalogImports(async () => {
    const { createDefaultMessages, defaultMessages } =
      await import('../../libs/sq-server-commons/src/l10n/messages.ts');
    if (!commercial) {
      return defaultMessages;
    }

    const { addonMessages } = await import(commercialCatalog.href);
    return createDefaultMessages(addonMessages);
  });
}
