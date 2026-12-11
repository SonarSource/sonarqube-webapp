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

import { fetchL10nBundle } from '../../api/l10n';
import { createDefaultMessages, defaultMessages } from '../../l10n/messages';
import { loadL10nBundle } from '../l10nBundle';
import { persistL10nBundleInCache } from '../l10nBundleCache';
import { mockAppState } from '../testMocks';

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['de']);
});

jest.mock('../../api/l10n', () => ({
  fetchL10nBundle: jest.fn().mockResolvedValue({
    effectiveLocale: 'de',
    messages: { foo: 'Foo', 'foo.bar': 'Foo Bar' },
  }),
}));

afterEach(() => {
  jest.restoreAllMocks();
  persistL10nBundleInCache({});
});

const APP_STATE = mockAppState({});

describe('#loadL10nBundle', () => {
  it('includes the fixed issue status used by dashboard legends', () => {
    expect(defaultMessages['issue.status.FIXED']).toBe('Fixed');
  });

  it('should fetch bundle without any timestamp', async () => {
    const bundle = await loadL10nBundle(APP_STATE);

    expect(fetchL10nBundle).toHaveBeenCalledWith({
      locale: 'de',
      ts: undefined,
    });

    expect(bundle.locale).toBe('de');
    expect(bundle.messages).toMatchObject({ foo: 'Foo', admin: 'Admin' });
  });

  it('should fetch bundle without local storage timestamp if locales are different', async () => {
    const cachedBundle = {
      timestamp: 'timestamp',
      locale: 'fr',
      messages: { cache: 'cache' },
    };
    persistL10nBundleInCache(cachedBundle);

    await loadL10nBundle(APP_STATE);

    expect(fetchL10nBundle).toHaveBeenCalledWith({
      locale: 'de',
      ts: undefined,
    });
  });

  it('should fetch bundle with cached bundle timestamp and browser locale', async () => {
    jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['de']);
    const cachedBundle = {
      timestamp: 'timestamp',
      locale: 'de',
      messages: { cache: 'cache' },
    };
    persistL10nBundleInCache(cachedBundle);

    await loadL10nBundle(APP_STATE);

    expect(fetchL10nBundle).toHaveBeenCalledWith({
      locale: 'de',
      ts: cachedBundle.timestamp,
    });
  });

  it('reuses cached translations without logging an error when the bundle is not modified', async () => {
    persistL10nBundleInCache({
      timestamp: 'timestamp',
      locale: 'de',
      messages: { admin: 'Verwaltung' },
    });
    jest.mocked(fetchL10nBundle).mockRejectedValueOnce({ status: 304 });
    const logError = jest.spyOn(console, 'error').mockReturnValue(undefined);

    const { locale, messages } = await loadL10nBundle(APP_STATE);

    expect(locale).toBe('de');
    expect(messages.admin).toBe('Verwaltung');
    expect(logError).not.toHaveBeenCalled();
  });

  it.each([
    { error: { status: 500 }, status: 500, languages: ['de'], locale: 'de' },
    { error: new Error('Network unavailable'), status: undefined, languages: ['de'], locale: 'de' },
    { error: null, status: undefined, languages: [], locale: 'en' },
  ])(
    'uses bundled translations and logs a fetch failure (status: $status, locale: $locale)',
    async ({ error, status, languages, locale }) => {
      persistL10nBundleInCache({});
      jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);
      jest.mocked(fetchL10nBundle).mockRejectedValueOnce(error);
      const logError = jest.spyOn(console, 'error').mockReturnValue(undefined);

      const bundle = await loadL10nBundle(APP_STATE, { admin: 'Bundled admin' });

      expect(bundle.locale).toBe(locale);
      expect(bundle.messages.admin).toBe('Bundled admin');
      expect(logError).toHaveBeenCalledWith('Unexpected status code:', status);
    },
  );

  it('should ignore core translations for default locale', async () => {
    jest.mocked(fetchL10nBundle).mockResolvedValueOnce({
      effectiveLocale: 'en',
      messages: { yes: 'No', newmessage: 'yes!' },
    });
    jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en']);

    const { messages } = await loadL10nBundle(APP_STATE);

    expect(messages.yes).toBe('Yes'); // overriden by defaults
    expect(messages.newmessage).toBe('yes!'); // added to defaults
  });

  it.each([
    ['en-US', 'Default addon message'],
    ['de', 'Translated addon message'],
  ])('preserves addon translation precedence in %s', async (locale, expected) => {
    const messageId = 'addon.example';
    jest.mocked(fetchL10nBundle).mockResolvedValueOnce({
      effectiveLocale: locale,
      messages: { [messageId]: 'Translated addon message' },
    });

    const { messages } = await loadL10nBundle(
      APP_STATE,
      createDefaultMessages({
        [messageId]: 'Default addon message',
        'addon.fallback': 'Shared fallback',
        'dashboard.sparkline.aria.flat': 'Addon-specific fallback',
        yes: 'Shared yes',
      }),
    );

    expect(messages[messageId]).toBe(expected);
    expect(messages['addon.fallback']).toBe('Shared fallback');
    expect(messages['dashboard.sparkline.aria.flat']).toBe('Addon-specific fallback');
    expect(messages.yes).toBe('Yes');
  });

  it.each([
    ["'{1}'", "'O'Neil {0} <team>'"],
    ["''{1}''", "'O'Neil {0} <team>'"],
    ['{1}', "O'Neil {0} <team>"],
  ])(
    'formats a GitHub validation message with the locale-pack placeholder %s',
    async (organizationPlaceholder, expectedOrganization) => {
      const messageId = 'settings.authentication.github.configuration.validation.valid_one';
      const organization = "O'Neil {0} <team>";
      jest.mocked(fetchL10nBundle).mockResolvedValueOnce({
        effectiveLocale: 'zh-TW',
        messages: { [messageId]: `{0} 的設定合法。即將同步 ${organizationPlaceholder}。` },
      });

      const { locale, messages } = await loadL10nBundle(APP_STATE);
      const { createIntl } = jest.requireActual<typeof import('react-intl')>('react-intl');
      const { formatMessage } = createIntl({ locale, messages });

      expect(
        formatMessage({ id: messageId }, { 0: '群組同步', 1: organization }, { ignoreTag: true }),
      ).toBe(`群組同步 的設定合法。即將同步 ${expectedOrganization}。`);
    },
  );

  it('should prefer bundled ICU messages for default locale variants', async () => {
    const messageId = 'dashboard.line_chart.limited_history_warning';
    jest.mocked(fetchL10nBundle).mockResolvedValueOnce({
      effectiveLocale: 'en-US',
      messages: {
        [messageId]: "Data available from '{date}' onwards.",
      },
    });
    jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);

    const { messages } = await loadL10nBundle(APP_STATE);

    expect(messages[messageId]).toBe(defaultMessages[messageId]);
  });
});
