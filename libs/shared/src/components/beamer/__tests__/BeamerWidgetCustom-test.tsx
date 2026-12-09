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

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getBeamerNewsList, getBeamerUnreadCount, markUnreadPosts } from '../../../api/beamer';
import { BEAMER_CACHE_DURATION_MS } from '../../../helpers/beamer';
import { mockLoggedInUser } from '../../../helpers/mocks/users';
import { renderWithContext } from '../../../helpers/test-utils';
import { BeamerNewsItem } from '../../../types/beamer';
import { CurrentUser } from '../../../types/users';
import { BeamerWidgetCustom } from '../BeamerWidgetCustom';

const mockBeamerContextData = jest.fn();
const mockGetBeamerAPIKey = jest.fn();

jest.unmock('react-intl'); // Assert actual accessible text, including plural forms

/* eslint-disable @typescript-eslint/no-unsafe-return */

jest.mock('~adapters/helpers/vendorConfig', () => ({
  useBeamerContextData: () => mockBeamerContextData(),
  getBeamerAPIKey: () => mockGetBeamerAPIKey(),
}));

jest.mock('../../../api/beamer', () => ({
  getBeamerNewsList: jest.fn(() => []),
  getBeamerUnreadCount: jest.fn(() => ({ count: 0 })),
  markUnreadPosts: jest.fn(),
}));

jest.mock('../../../helpers/beamer', () => ({
  ...jest.requireActual('../../../helpers/beamer'),
  BEAMER_PAGE_SIZE: 2,
}));

const mockedCurrentUser = mockLoggedInUser({ id: 'test-user-id' });

const mockNewsData: BeamerNewsItem[] = [
  {
    id: 1,
    category: 'new;feature',
    date: '2024-01-15',
    translations: [
      {
        category: 'new;feature',
        content: 'We are excited to announce a new feature',
        contentHtml: '<p>We are excited to announce a new feature</p>',
        language: 'en',
        linkUrl: 'https://example.com',
        linkText: 'Learn more',
        postUrl: 'https://example.com/post/1',
        title: 'New Feature Release',
      },
    ],
  },
  {
    id: 2,
    category: 'announcement',
    date: '2024-01-10',
    translations: [
      {
        category: 'announcement',
        content: 'Scheduled maintenance on Sunday',
        contentHtml: '<p>Scheduled maintenance on Sunday</p>',
        language: 'en',
        postUrl: 'https://example.com/post/2',
        title: 'Maintenance Notice',
      },
    ],
  },
];

const MOCK_FILTER = 'userPersona:standardUser;productVersion:5.2';
const MOCK_UNREAD_COUNT_CACHE_KEY = `sonarqube.beamer-unread-count.${mockedCurrentUser.id}.${MOCK_FILTER}`;

beforeEach(() => {
  jest.clearAllMocks();
  mockBeamerContextData.mockReturnValue(MOCK_FILTER);
  mockGetBeamerAPIKey.mockReturnValue('test-api-key');
  jest.mocked(getBeamerNewsList).mockResolvedValue(mockNewsData);
  jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count: 3 });
  jest.mocked(markUnreadPosts).mockResolvedValue(undefined);
});

afterEach(() => {
  localStorage.clear();
});

describe('BeamerWidgetCustom', () => {
  it('should not render when user is not logged in', () => {
    renderBeamerWidgetCustom({ currentUser: { isLoggedIn: false } });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should render bell icon for logged in user', async () => {
    renderBeamerWidgetCustom();
    expect(await screen.findByRole('button')).toBeInTheDocument();
    expect(screen.getByRole('button')).toHaveAccessibleName('Product news');
  });

  it('should hide counter by default', async () => {
    renderBeamerWidgetCustom();

    expect(await screen.findByRole('button')).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
  });

  it.each([
    { count: 1, name: 'Product news, 1 unread update' },
    { count: 3, name: 'Product news, 3 unread updates' },
  ])('should include unread count $count in the accessible name', async ({ count, name }) => {
    jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count });

    renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByRole('button', { name })).toBeInTheDocument();

    const badge = screen.getByTestId('product-news-unread-count');

    expect(badge).toBeVisible();
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(badge).toHaveTextContent(new RegExp(`^${count}$`));
  });

  it('should remove the unread count from the accessible name when the counter is hidden', async () => {
    const { rerender } = renderBeamerWidgetCustom({ hideCounter: false });

    expect(
      await screen.findByRole('button', { name: 'Product news, 3 unread updates' }),
    ).toBeInTheDocument();

    rerender(<BeamerWidgetCustom hideCounter />);

    expect(screen.getByRole('button', { name: 'Product news' })).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
  });

  it('should not show counter when hideCounter is false but no unread count', async () => {
    jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count: 0 });
    renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByRole('button', { name: 'Product news' })).toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('should open news panel when bell icon is clicked', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText("What's new on SonarQube")).toBeInTheDocument();
    expect(getBeamerNewsList).toHaveBeenCalled();
    expect(markUnreadPosts).toHaveBeenCalled();
  });

  it('should display news items in the panel', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText('New Feature Release')).toBeInTheDocument();
    expect(screen.getByText('Maintenance Notice')).toBeInTheDocument();
    expect(screen.getByText('new')).toBeInTheDocument();
    expect(screen.getByText('feature')).toBeInTheDocument();
    expect(screen.getByText('announcement')).toBeInTheDocument();
  });

  it('should format dates correctly', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText('January 15, 2024')).toBeInTheDocument();
    expect(screen.getByText('January 10, 2024')).toBeInTheDocument();
  });

  it('should render HTML content safely', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText('We are excited to announce a new feature')).toBeInTheDocument();
    expect(screen.getByText('Scheduled maintenance on Sunday')).toBeInTheDocument();
  });

  it('should render link when linkUrl is provided', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    const link = screen.getByRole('link', { name: /Learn more/ });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'https://example.com');
  });

  it('should not render link when linkUrl is not provided', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getAllByRole('link')).toHaveLength(1); // Only one link should be present
  });

  it('should show error message when news list fails to load', async () => {
    const user = userEvent.setup();
    jest.mocked(getBeamerNewsList).mockRejectedValue(new Error('API Error'));

    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText('Failed to load news')).toBeInTheDocument();
  });

  it('should show no news message when news list is empty', async () => {
    const user = userEvent.setup();
    jest.mocked(getBeamerNewsList).mockResolvedValueOnce([]);

    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(screen.getByText('No news available')).toBeInTheDocument();
  });

  it('should show load more button when there are more pages', async () => {
    const user = userEvent.setup();

    // First call returns full page, second call returns empty to simulate no more pages
    jest
      .mocked(getBeamerNewsList)
      .mockResolvedValueOnce(mockNewsData) // First page
      .mockResolvedValueOnce([]); // Second page (empty)

    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    const loadMoreButton = screen.getByRole('button', { name: 'Load more' });
    expect(loadMoreButton).toBeInTheDocument();

    await user.click(loadMoreButton);
    expect(getBeamerNewsList).toHaveBeenCalledTimes(2);
  });

  it('should filter out news items without translations', async () => {
    const user = userEvent.setup();
    const newsWithMissingTranslations: BeamerNewsItem[] = [
      ...mockNewsData,
      {
        id: 3,
        category: 'update',
        date: '2024-01-05',
        translations: [],
      },
    ];

    jest.mocked(getBeamerNewsList).mockResolvedValueOnce(newsWithMissingTranslations);

    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    expect(await screen.findByText('New Feature Release')).toBeInTheDocument();
    expect(screen.getByText('Maintenance Notice')).toBeInTheDocument();
    expect(screen.queryByText('update')).not.toBeInTheDocument();
  });

  it('should render but queries disabled when beamer context data is not available', async () => {
    mockBeamerContextData.mockReturnValue(undefined);

    renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByRole('button', { name: 'Product news' })).toBeInTheDocument();
    // When context data is undefined, API calls should not be made
    expect(getBeamerUnreadCount).not.toHaveBeenCalled();
  });

  it('should use cached unread count from localStorage and skip the API call', async () => {
    localStorage.setItem(
      MOCK_UNREAD_COUNT_CACHE_KEY,
      JSON.stringify({ data: { count: 7 }, timestamp: Date.now() }),
    );
    renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(getBeamerUnreadCount).not.toHaveBeenCalled();
  });

  it('should use the cached unread count matching the filter when the filter changes', async () => {
    const partialFilter = 'region:eu';
    mockBeamerContextData.mockReturnValue(partialFilter);
    localStorage.setItem(
      MOCK_UNREAD_COUNT_CACHE_KEY,
      JSON.stringify({ data: { count: 7 }, timestamp: Date.now() }),
    );
    const { rerender } = renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(getBeamerUnreadCount).toHaveBeenCalledWith({
      filter: partialFilter,
      userId: mockedCurrentUser.id,
    });

    mockBeamerContextData.mockReturnValue(MOCK_FILTER);
    rerender(<BeamerWidgetCustom hideCounter={false} />);

    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(getBeamerUnreadCount).toHaveBeenCalledTimes(1);
  });

  it('should fetch a new unread count from the API when the timestamp is older than a week', async () => {
    jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count: 2 });
    localStorage.setItem(
      MOCK_UNREAD_COUNT_CACHE_KEY,
      JSON.stringify({
        data: { count: 7 },
        timestamp: Date.now() - BEAMER_CACHE_DURATION_MS - 1000,
      }),
    );
    renderBeamerWidgetCustom({ hideCounter: false });

    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(getBeamerUnreadCount).toHaveBeenCalled();
  });

  it('should clear unread count cache and refetch from API when marking posts as read', async () => {
    jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count: 2 });
    localStorage.setItem(
      MOCK_UNREAD_COUNT_CACHE_KEY,
      JSON.stringify({ data: { count: 5 }, timestamp: Date.now() }),
    );

    const user = userEvent.setup();
    renderBeamerWidgetCustom({ hideCounter: false });

    // Cache hit — API not called
    expect(await screen.findByText('5')).toBeInTheDocument();
    expect(getBeamerUnreadCount).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Product news, 5 unread updates' }));

    // markUnreadPosts clears the cache and invalidates the query, triggering a fresh API call
    expect(await screen.findByText('2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(
      screen.getByRole('button', { name: 'Product news, 2 unread updates' }),
    ).toBeInTheDocument();

    expect(markUnreadPosts).toHaveBeenCalled();
    expect(getBeamerUnreadCount).toHaveBeenCalled();
  });

  it('should use correct badge variety for categories', async () => {
    const user = userEvent.setup();
    renderBeamerWidgetCustom();

    await user.click(await screen.findByRole('button'));

    const newBadge = screen.getByText('new');
    expect(newBadge).toBeInTheDocument();
  });

  it('should restore the generic accessible name when no unread news remains', async () => {
    jest.mocked(getBeamerUnreadCount).mockResolvedValue({ count: 0 });

    localStorage.setItem(
      MOCK_UNREAD_COUNT_CACHE_KEY,
      JSON.stringify({ data: { count: 3 }, timestamp: Date.now() }),
    );

    const { user } = renderBeamerWidgetCustom({ hideCounter: false });

    await user.click(await screen.findByRole('button', { name: 'Product news, 3 unread updates' }));
    await user.click(await screen.findByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('button', { name: 'Product news' })).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
  });
});

function renderBeamerWidgetCustom(
  overrides: { currentUser?: CurrentUser; hideCounter?: boolean } = {},
) {
  const { hideCounter, currentUser } = overrides;
  return renderWithContext(<BeamerWidgetCustom hideCounter={hideCounter} />, {
    initialCurrentUser: currentUser ?? mockedCurrentUser,
    messages: 'real', // Use the product catalog so assertions cover the shipped translations
  });
}
