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

import { Button, ButtonGroup, ButtonVariety, Text } from '@sonarsource/echoes-react';
import * as React from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { Checkbox, Modal } from '~design-system';
import { save } from '~shared/helpers/storage';

import { formatMeasure } from '~adapters/helpers/measures';
import { HotspotStatusOption } from '~sq-server-commons/types/security-hotspots';
import { SHOW_STATUS_DIALOG_STORAGE_KEY } from '../constants';

export interface StatusUpdateSuccessModalProps {
  hotspotsReviewedMeasure?: string;
  lastStatusChangedTo?: HotspotStatusOption;
  onClose: () => void;
  onSwitchFilterToStatusOfUpdatedHotspot: () => void;
}

export default function StatusUpdateSuccessModal(props: StatusUpdateSuccessModalProps) {
  const { formatMessage } = useIntl();

  const { hotspotsReviewedMeasure, lastStatusChangedTo } = props;

  const [isChecked, setIsChecked] = React.useState(false);

  if (!lastStatusChangedTo) {
    return null;
  }

  const closingHotspots = lastStatusChangedTo !== HotspotStatusOption.TO_REVIEW;
  const statusLabel = formatMessage({
    id: ['hotspots.status_option', lastStatusChangedTo].join('.'),
  });
  const modalTitle = closingHotspots
    ? formatMessage({ id: 'hotspots.congratulations' })
    : formatMessage({ id: 'hotspots.update.success' });

  const handleCheckboxChange = (value: boolean) => {
    setIsChecked(value);
    save(SHOW_STATUS_DIALOG_STORAGE_KEY, (!value).toString());
  };

  return (
    <Modal onClose={props.onClose}>
      <p className="sw:hidden" id="modal_header_title">
        {modalTitle}
      </p>
      <h2 className="sw:heading-lg sw:text-center">
        <FormattedMessage
          id="hotspots.successful_status_change_to_x"
          ignoreTag
          values={{ 0: String(statusLabel) }}
        />
      </h2>
      <div className="sw:text-center sw:mt-8 sw:typo-default">
        <FormattedMessage
          id="hotspots.find_in_status_filter_x"
          values={{
            status_label: <strong>{statusLabel}</strong>,
          }}
        />
        {closingHotspots && (
          <p className="sw:mt-2">
            <FormattedMessage
              id="hotspots.x_done_keep_going"
              values={{
                percentage: (
                  <strong>
                    {formatMeasure(hotspotsReviewedMeasure, 'PERCENT', {
                      omitExtraDecimalZeros: true,
                    })}
                  </strong>
                ),
              }}
            />
          </p>
        )}
      </div>
      <Checkbox checked={isChecked} className="sw:mt-8" onCheck={handleCheckboxChange}>
        <Text className="sw:ml-2" isSubtle>
          <FormattedMessage id="hotspots.success_dialog.do_not_show" />
        </Text>
      </Checkbox>
      <ButtonGroup className="sw:mt-4">
        <Button
          onClick={() => {
            props.onSwitchFilterToStatusOfUpdatedHotspot();
            props.onClose();
          }}
        >
          <FormattedMessage
            id="hotspots.see_x_hotspots"
            ignoreTag
            values={{ 0: String(statusLabel) }}
          />
        </Button>
        <Button onClick={props.onClose} variety={ButtonVariety.Primary}>
          <FormattedMessage id="hotspots.continue_to_next_hotspot" />
        </Button>
      </ButtonGroup>
    </Modal>
  );
}
