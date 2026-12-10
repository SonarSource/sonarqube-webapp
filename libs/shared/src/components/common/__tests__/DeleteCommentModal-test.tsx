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

import { Button } from '@sonarsource/echoes-react';
import { screen } from '@testing-library/react';
import { useState } from 'react';
import { renderWithRouter } from '../../../helpers/test-utils';
import { DeleteCommentModal, DeleteCommentModalProps } from '../DeleteCommentModal';

it('should trigger delete comment', async () => {
  const onSubmit = jest.fn();
  const onCancel = jest.fn();
  const { user } = await setupWithProps({ onCancel, onSubmit });

  await screen.findByText('Do you want to delete this comment?');

  expect(onSubmit).not.toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'delete' }));

  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
});

it.each(['cancel', 'modal.close'])('dismisses with %s and restores focus', async (name) => {
  const onCancel = jest.fn();
  const onSubmit = jest.fn();
  const { user } = await setupWithProps({ onCancel, onSubmit });

  await user.click(screen.getByRole('button', { name }));

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete comment' })).toHaveFocus();
});

it('announces the confirmation as the dialog description', async () => {
  await setupWithProps();

  expect(await screen.findByRole('dialog', { name: 'Delete comment' })).toHaveAccessibleDescription(
    'Do you want to delete this comment?',
  );
});

it('dismisses with Escape without deleting', async () => {
  const onCancel = jest.fn();
  const onSubmit = jest.fn();
  const { user } = await setupWithProps({ onCancel, onSubmit });

  await screen.findByRole('dialog', { name: 'Delete comment' });
  await user.keyboard('{Escape}');

  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete comment' })).toHaveFocus();
});

async function setupWithProps(
  props: Partial<Pick<DeleteCommentModalProps, 'onCancel' | 'onSubmit'>> = {},
) {
  function DeleteComment() {
    const [isOpen, setIsOpen] = useState(false);

    return (
      <DeleteCommentModal
        description="Do you want to delete this comment?"
        isOpen={isOpen}
        onCancel={() => {
          props.onCancel?.();
          setIsOpen(false);
        }}
        onOpen={() => {
          setIsOpen(true);
        }}
        onSubmit={props.onSubmit ?? jest.fn()}
        title="Delete comment"
      >
        <Button>Delete comment</Button>
      </DeleteCommentModal>
    );
  }

  const result = renderWithRouter(<DeleteComment />);

  await result.user.click(screen.getByRole('button', { name: 'Delete comment' }));

  return result;
}
