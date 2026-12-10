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

import { Button, ButtonVariety, Modal } from '@sonarsource/echoes-react';
import { ReactElement } from 'react';
import { FormattedMessage } from 'react-intl';

export interface DeleteCommentModalProps {
  children: ReactElement;
  description: string;
  isOpen: boolean;
  onCancel: () => void;
  onOpen: () => void;
  onSubmit: () => void;
  title: string;
}

export function DeleteCommentModal({
  children,
  description,
  isOpen,
  onCancel,
  onOpen,
  onSubmit,
  title,
}: Readonly<DeleteCommentModalProps>) {
  return (
    <Modal
      description={description}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (open) {
          onOpen();
        } else {
          onCancel();
        }
      }}
      primaryButton={
        <Button onClick={onSubmit} variety={ButtonVariety.Danger}>
          <FormattedMessage id="delete" />
        </Button>
      }
      secondaryButton={
        <Button onClick={onCancel}>
          <FormattedMessage id="cancel" />
        </Button>
      }
      title={title}
    >
      {children}
    </Modal>
  );
}
