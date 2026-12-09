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

import styled from '@emotion/styled';
import {
  Badge,
  BadgeCounter,
  BadgeVariety,
  Button,
  cssVar,
  Divider,
  Heading,
  IconBell,
  Layout,
  Link,
  MessageCallout,
  Modal,
  Spinner,
  Text,
} from '@sonarsource/echoes-react';
import { isEmpty } from 'lodash';
import { useCallback, useMemo, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useCurrentUser } from '~adapters/helpers/users';
import { useBeamerContextData } from '~adapters/helpers/vendorConfig';
import { SafeHTMLInjection, SanitizeLevel } from '../../helpers/sanitize';
import { isDefined, isStringDefined } from '../../helpers/types';
import { isLoggedIn } from '../../helpers/users';
import {
  useBeamerNewsListQuery,
  useBeamerUnreadCountQuery,
  useMarkUnreadPostsMutation,
} from '../../queries/beamer';
import DateFormatter from '../intl/DateFormatter';
import { HtmlFormatter } from '../typography/HtmlFormatter';

interface Props {
  hideCounter?: boolean;
}

const badgeVarietyForCategory: Record<string, BadgeVariety> = {
  new: BadgeVariety.Info,
};

/**
 * Outer shell: waits for the user to load, then mounts the content.
 * The filter stays undefined until all its sources are loaded; the inner
 * component's queries are disabled until then.
 */
export function BeamerWidgetCustom({ hideCounter = true }: Readonly<Props>) {
  const { currentUser } = useCurrentUser();
  const filter = useBeamerContextData();

  if (!isLoggedIn(currentUser)) {
    return null;
  }

  return (
    <BeamerWidgetContent filter={filter ?? ''} hideCounter={hideCounter} userId={currentUser.id} />
  );
}

interface ContentProps {
  filter: string;
  hideCounter: boolean;
  userId: string;
}

function BeamerWidgetContent({ filter, hideCounter, userId }: Readonly<ContentProps>) {
  const { formatMessage } = useIntl();

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const { data: unreadCountData } = useBeamerUnreadCountQuery(
    { filter, userId },
    { enabled: isStringDefined(filter) },
  );

  const {
    data: newsListData,
    isLoading: isNewsListLoading,
    isError: newsListError,
    fetchNextPage: fetchNextPageOfNews,
    hasNextPage: hasNextPageOfNews,
    isFetching: isFetchingNews,
  } = useBeamerNewsListQuery(
    { filter, userId },
    { enabled: isStringDefined(filter) && isPanelOpen },
  );

  const flattenedNewsData = useMemo(() => newsListData?.pages.flat() ?? [], [newsListData]);

  const { mutate: markUnreadPostsAsRead } = useMarkUnreadPostsMutation({ filter, userId });

  const handleOnClick = useCallback(() => {
    setIsPanelOpen(true);
    markUnreadPostsAsRead();
  }, [markUnreadPostsAsRead]);

  const unreadCount = unreadCountData?.count ?? 0;
  const showUnreadCount = !hideCounter && unreadCount > 0;

  const accessibleLabel = showUnreadCount
    ? formatMessage({ id: 'global_nav.news.tooltip.unread' }, { count: unreadCount })
    : formatMessage({ id: 'global_nav.news.tooltip' });

  return (
    <div className="sw:relative">
      <NewsPanel
        content={
          <div>
            <Divider />
            <div className="sw:flex sw:justify-center">
              <Spinner className="sw:mt-4" isLoading={isNewsListLoading} />
            </div>

            {newsListError && (
              <MessageCallout className="sw:m-2" variety="danger">
                <FormattedMessage id="beamer.news.error" />
              </MessageCallout>
            )}

            {flattenedNewsData
              ?.filter((newsItem) => isDefined(newsItem.translations[0]))
              .map((newsItem) => (
                <NewsItem key={newsItem.id}>
                  <div className="sw:flex sw:justify-between">
                    <div className="sw:flex sw:flex-wrap sw:gap-4">
                      {newsItem.category.split(';').map((category) => (
                        <Badge
                          key={category}
                          size="medium"
                          variety={badgeVarietyForCategory[category] ?? 'neutral'}
                        >
                          {category}
                        </Badge>
                      ))}
                    </div>
                    <Text className="sw:text-nowrap sw:ml-2">
                      <DateFormatter date={newsItem.date} long />
                    </Text>
                  </div>

                  <Heading as="h3" className="sw:my-4">
                    {newsItem.translations[0].title}
                  </Heading>

                  <HtmlFormatter>
                    <SafeHTMLInjection
                      htmlAsString={newsItem.translations[0].contentHtml}
                      sanitizeLevel={SanitizeLevel.USER_INPUT}
                    />
                  </HtmlFormatter>

                  {isStringDefined(newsItem.translations[0].linkUrl) && (
                    <div className="sw:mt-8">
                      <Link enableOpenInNewTab to={newsItem.translations[0].linkUrl}>
                        {newsItem.translations[0].linkText ?? newsItem.translations[0].linkUrl}
                      </Link>
                    </div>
                  )}
                </NewsItem>
              ))}

            {isEmpty(flattenedNewsData) && (
              <div className="sw:p-5 sw:text-center">
                <Text>
                  <FormattedMessage id="beamer.news.no_news" />
                </Text>
              </div>
            )}

            {hasNextPageOfNews && (
              <div className="sw:flex sw:justify-center">
                <Button
                  isDisabled={isFetchingNews}
                  isLoading={isFetchingNews}
                  onClick={() => fetchNextPageOfNews()}
                  size="medium"
                >
                  <FormattedMessage id="load_more" />
                </Button>
              </div>
            )}
          </div>
        }
        title={<FormattedMessage id="beamer.panel.title" />}
      >
        <Layout.GlobalNavigation.Action
          Icon={IconBell}
          ariaLabel={accessibleLabel}
          isIconFilled
          onClick={isStringDefined(filter) ? handleOnClick : undefined}
          size="medium"
          variety="default-ghost"
        />
      </NewsPanel>

      {showUnreadCount && (
        <UnreadBadge
          aria-hidden="true"
          data-testid="product-news-unread-count"
          value={unreadCount}
        />
      )}
    </div>
  );
}

const UnreadBadge = styled(BadgeCounter)`
  position: absolute;
  top: 0px;
  right: 0px;
  background: ${cssVar('color-background-accent-default')};
  color: ${cssVar('color-text-on-color')};
`;

const NewsPanel = styled(Modal)`
  // reset Modal styles
  transform: unset;
  left: unset;
  max-height: unset;
  border-radius: 0;
  box-shadow: none;

  // Place correctly
  top: 0;
  bottom: 0;
  right: 0;
  width: 400px;
  background: ${cssVar('color-surface-default')};
  border-left: 1px solid ${cssVar('color-border-bold')};
`;

const NewsItem = styled.div`
  padding: ${cssVar('dimension-space-200')} 0;
  border-bottom: ${cssVar('border-width-default')} solid ${cssVar('color-border-weak')};
  margin-bottom: ${cssVar('dimension-space-300')};
`;
