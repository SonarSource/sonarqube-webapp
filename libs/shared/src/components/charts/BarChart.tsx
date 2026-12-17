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
import { cssVar, Tooltip } from '@sonarsource/echoes-react';
import { max } from 'd3-array';
import { ScaleBand, scaleBand, ScaleLinear, scaleLinear } from 'd3-scale';
import { ReactNode } from 'react';
import { Key } from '../../helpers/keyboard';

export interface BarChartDataPoint {
  description: string;
  tooltip?: ReactNode;
  x: number;
  y: number;
}

export interface BarChartProps<T> {
  barsWidth: number;
  data: Array<BarChartDataPoint & T>;
  height: number;
  onBarClick: (point: BarChartDataPoint & T) => void;
  padding?: [number, number, number, number];
  width: number;
  xValues?: string[];
}

function BarChart<T>(props: Readonly<BarChartProps<T>>) {
  const { barsWidth, data, width, height, padding = [10, 10, 10, 10], xValues } = props;

  const availableWidth = width - padding[1] - padding[3];
  const availableHeight = height - padding[0] - padding[2];

  const innerPadding = (availableWidth - barsWidth * data.length) / (data.length - 1);
  const relativeInnerPadding = innerPadding / (innerPadding + barsWidth);

  const maxY = max(data, (d) => d.y) as number;
  const xScale = scaleBand<number>()
    .domain(data.map((d) => d.x))
    .range([0, availableWidth])
    .paddingInner(relativeInnerPadding);
  const yScale = scaleLinear().domain([0, maxY]).range([availableHeight, 0]);

  return (
    <svg className="bar-chart" height={height} width={width}>
      <g transform={`translate(${padding[3]}, ${padding[0]})`}>
        <Xvalues
          data={data}
          onBarClick={props.onBarClick}
          xScale={xScale}
          xValues={xValues}
          yScale={yScale}
        />
        <Bars
          barsWidth={barsWidth}
          data={data}
          onBarClick={props.onBarClick}
          xScale={xScale}
          yScale={yScale}
        />
      </g>
    </svg>
  );
}

function Xvalues<T>(
  props: {
    xScale: ScaleBand<number>;
    yScale: ScaleLinear<number, number>;
  } & Pick<BarChartProps<T>, 'data' | 'xValues' | 'onBarClick'>,
) {
  const { data, xValues = [], xScale, yScale } = props;

  if (!xValues.length) {
    return null;
  }

  const ticks = xValues.map((value, index) => {
    const point = data[index];
    const x = Math.round((xScale(point.x) as number) + xScale.bandwidth() / 2);
    const y = yScale(point.y);

    return (
      <Tooltip content={point.tooltip} key={index}>
        <BarChartTick
          className="sw:typo-default sw:cursor-pointer"
          dy="-0.5em"

          onClick={() => {
            props.onBarClick(point);
          }}
          x={x}
          y={y}
        >
          {value}
        </BarChartTick>
      </Tooltip>
    );
  });
  return <g>{ticks}</g>;
}

function Bars<T>(
  props: {
    xScale: ScaleBand<number>;
    yScale: ScaleLinear<number, number>;
  } & Pick<BarChartProps<T>, 'data' | 'barsWidth' | 'onBarClick'>,
) {
  const { barsWidth, data, xScale, yScale } = props;

  const bars = data.map((point, index) => {
    const x = Math.round(xScale(point.x) as number);
    const maxY = yScale.range()[0];
    const y = Math.round(yScale(point.y)) - /* minimum bar height */ 1;
    const height = maxY - y;
    const rect = (
      <Tooltip content={point.tooltip} key={index}>
        <BarChartBar
          aria-label={point.description}
          className="sw:cursor-pointer"
          height={height}
          onClick={() => {
            props.onBarClick(point);
          }}
          onKeyDown={(e) => {
            if ([Key.Enter, Key.Space].includes(e.key as Key)) {
              e.preventDefault();
              props.onBarClick(point);
            }
          }}
          role="button"
          tabIndex={0}
          width={barsWidth}
          x={x}
          y={y}
        />
      </Tooltip>
    );
    return rect;
  });
  return <g>{bars}</g>;
}

const BarChartTick = styled.text`
  fill: ${cssVar('color-text-subtle')};
  text-anchor: middle;
`;

const BarChartBar = styled.rect`
  fill: ${cssVar('color-background-accent-default')};

  &:hover {
    fill: ${cssVar('color-background-accent-hover')};
  }

  &:focus-visible {
    outline: ${cssVar('focus-border-width-default')} solid ${cssVar('color-focus-default')};
    outline-offset: ${cssVar('focus-border-offset-default')};
  }
`;

export { BarChart };
