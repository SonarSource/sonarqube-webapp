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

import { getIntl } from '../helpers/l10nBundle';
import { LinkStandalone, toast } from '@sonarsource/echoes-react';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { IntlShape, useIntl } from 'react-intl';
import { To } from 'react-router';
import { createQueryHook, StaleTime } from '~shared/queries/common';
import {
  getReportStatus,
  subscribeToEmailReport,
  unsubscribeFromEmailReport,
} from '../api/component-report';

import { ComponentReportStatus } from '../types/component-report';
import { Component } from '../types/types';

const getStatusKey = (componentKey: string, branchKey?: string) => {
  return ['subscription', 'project-report', componentKey, branchKey];
};

export const useGetReportStatusQuery = createQueryHook(
  (data: { branchKey?: string; componentKey: string }) => {
    return queryOptions({
      queryKey: getStatusKey(data.componentKey, data.branchKey),
      queryFn: () => getReportStatus(data.componentKey, data.branchKey),
      staleTime: StaleTime.NEVER,
    });
  },
);

export const useSubscribeToEmailReportMutation = () => {
  const queryClient = useQueryClient();
  const intl = useIntl();
  const { formatMessage } = intl;

  return useMutation({
    mutationFn: (data: { branchKey?: string; component: Component; reportSettingsLink?: To }) =>
      subscribeToEmailReport(data.component.key, data.branchKey),
    onSuccess: (_, data) => {
      const status = queryClient.getQueryData<Awaited<ReturnType<typeof getReportStatus>>>(
        getStatusKey(data.component.key, data.branchKey),
      );

      if (status) {
        queryClient.setQueryData(getStatusKey(data.component.key, data.branchKey), {
          ...status,
          subscribed: true,
        });

        const message = getTranslationMessage(true, data.component, intl, status);
        const { reportSettingsLink } = data;

        if (reportSettingsLink) {
          toast.success({
            actions: ({ dismiss }) => (
              <LinkStandalone onClick={dismiss} to={reportSettingsLink}>
                {formatMessage({ id: 'component_report.subscribe_x_success_action' })}
              </LinkStandalone>
            ),
            description: message,
            duration: 'infinite',
            isDismissable: true,
          });
        } else {
          toast.success({ description: message });
        }
      }
    },
  });
};

export const useUnsubscribeFromEmailReportMutation = () => {
  const queryClient = useQueryClient();
  const intl = useIntl();

  return useMutation({
    mutationFn: (data: { branchKey?: string; component: Component }) =>
      unsubscribeFromEmailReport(data.component.key, data.branchKey),
    onSuccess: (_, data) => {
      const status = queryClient.getQueryData<Awaited<ReturnType<typeof getReportStatus>>>(
        getStatusKey(data.component.key, data.branchKey),
      );

      if (status) {
        queryClient.setQueryData(getStatusKey(data.component.key, data.branchKey), {
          ...status,
          subscribed: false,
        });
      }
      toast.success({
        description: getTranslationMessage(false, data.component, intl, status),
      });
    },
  });
};

const getTranslationMessage = (
  subscribed: boolean,
  component: Component,
  intl: IntlShape,
  status?: ComponentReportStatus,
) => {
  let translationKey = subscribed
    ? 'component_report.subscribe_x_success'
    : 'component_report.unsubscribe_x_success';

  if (!status) {
    translationKey += '_no_frequency';
  }

  const frequencyTranslation = getIntl()
    .formatMessage({
      id: ['report.frequency', status?.componentFrequency ?? status?.globalFrequency ?? ''].join(
        '.',
      ),
    })
    .toLowerCase();

  const qualifierTranslation = getIntl()
    .formatMessage({ id: ['qualifier', component.qualifier].join('.') })
    .toLowerCase();

  return intl.formatMessage(
    { id: translationKey },
    { frequency: frequencyTranslation, qualifier: qualifierTranslation },
  );
};
