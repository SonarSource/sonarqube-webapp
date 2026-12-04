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

import { useIntl } from 'react-intl';
import { isWebUri } from 'valid-url';
import InputValidationField from '~sq-server-commons/components/controls/InputValidationField';
import ValidationModal from '~sq-server-commons/components/controls/ValidationModal';

import { WebhookBasePayload, WebhookResponse } from '~sq-server-commons/types/webhook';
import UpdateWebhookSecretField from './UpdateWebhookSecretField';

interface Props {
  onClose: () => void;
  onDone: (data: WebhookBasePayload) => Promise<void>;
  webhook?: WebhookResponse;
}

export default function CreateWebhookForm({ webhook, onClose, onDone }: Props) {
  const { formatMessage } = useIntl();

  const isUpdate = !!webhook;
  const modalHeader = isUpdate
    ? formatMessage({ id: 'webhooks.update' })
    : formatMessage({ id: 'webhooks.create' });
  const confirmButtonText = isUpdate
    ? formatMessage({ id: 'update_verb' })
    : formatMessage({ id: 'create' });

  function handleValidate(data: WebhookBasePayload) {
    const { name, secret, url } = data;
    const errors: { name?: string; secret?: string; url?: string } = {};
    if (!name.trim()) {
      errors.name = formatMessage({ id: 'webhooks.name.required' });
    }
    if (!url.trim()) {
      errors.url = formatMessage({ id: 'webhooks.url.required' });
    } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
      errors.url = formatMessage({ id: 'webhooks.url.bad_protocol' });
    } else if (!isWebUri(url)) {
      errors.url = formatMessage({ id: 'webhooks.url.bad_format' });
    }
    if (secret && (secret.length > 200 || secret.length < 16)) {
      errors.secret = formatMessage({ id: 'webhooks.secret.bad_format' });
    }
    return errors;
  }

  return (
    <ValidationModal
      confirmButtonText={confirmButtonText}
      header={modalHeader}
      initialValues={{
        name: webhook?.name ?? '',
        url: webhook?.url ?? '',
        secret: isUpdate ? undefined : '',
      }}
      onClose={onClose}
      onSubmit={onDone}
      validate={handleValidate}
    >
      {({ dirty, errors, handleBlur, handleChange, isSubmitting, touched, values }) => (
        <>
          <InputValidationField
            autoFocus
            dirty={dirty}
            disabled={isSubmitting}
            error={errors.name}
            id="webhook-name"
            label={formatMessage({ id: 'webhooks.name' })}
            name="name"
            onBlur={handleBlur}
            onChange={handleChange}
            required
            touched={touched.name}
            type="text"
            value={values.name}
          />
          <InputValidationField
            description={formatMessage({ id: 'webhooks.url.description' })}
            dirty={dirty}
            disabled={isSubmitting}
            error={errors.url}
            id="webhook-url"
            label={formatMessage({ id: 'webhooks.url' })}
            name="url"
            onBlur={handleBlur}
            onChange={handleChange}
            required
            touched={touched.url}
            type="text"
            value={values.url}
          />
          <UpdateWebhookSecretField
            description={`${formatMessage({ id: 'webhooks.secret.description' })}${
              isUpdate ? ` ${formatMessage({ id: 'webhooks.secret.description.update' })}` : ''
            }`}
            dirty={dirty}
            disabled={isSubmitting}
            error={errors.secret}
            id="webhook-secret"
            isUpdateForm={isUpdate}
            label={formatMessage({ id: 'webhooks.secret' })}
            name="secret"
            onBlur={handleBlur}
            onChange={handleChange}
            touched={touched.secret}
            type="password"
            value={values.secret}
          />
        </>
      )}
    </ValidationModal>
  );
}
