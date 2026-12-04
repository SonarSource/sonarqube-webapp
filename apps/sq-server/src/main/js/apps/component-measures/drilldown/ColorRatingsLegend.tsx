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
import {
  BUBBLE_BORDER_COLORS,
  BUBBLE_COLORS,
  BubbleColorVal,
  ColorFilterOption,
  ColorsLegend,
} from '~design-system';
import { MetricType } from '~shared/types/metrics';

import { formatMeasure } from '~adapters/helpers/measures';

export interface ColorRatingsLegendProps {
  className?: string;
  filters: { [rating: number]: boolean };
  onRatingClick: (selection: number) => void;
}

export default function ColorRatingsLegend(props: ColorRatingsLegendProps) {
  const { formatMessage } = useIntl();

  const { className, filters } = props;
  const RATINGS = [1, 2, 3, 4, 5];

  const ratingsColors = RATINGS.map((rating: BubbleColorVal) => {
    const formattedMeasure = formatMeasure(rating, MetricType.Rating);
    return {
      overlay: formatMessage(
        { id: 'component_measures.legend.help_x' },
        { 0: String(formattedMeasure) },
        { ignoreTag: true },
      ),
      ariaLabel: formatMessage(
        { id: 'component_measures.legend.help_x' },
        { 0: String(formattedMeasure) },
        { ignoreTag: true },
      ),
      label: formattedMeasure,
      value: rating,
      selected: !filters[rating],
      backgroundColor: BUBBLE_COLORS[rating],
      borderColor: BUBBLE_BORDER_COLORS[rating],
    };
  });

  const handleColorClick = (color: ColorFilterOption) => {
    props.onRatingClick(color.value as number);
  };

  return (
    <ColorsLegend className={className} colors={ratingsColors} onColorClick={handleColorClick} />
  );
}
