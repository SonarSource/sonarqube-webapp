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

import { cssVar } from '@sonarsource/echoes-react';
import { CSSProperties } from 'react';

/**
 * Native `<progress>` for built-in semantics. Its track and fill are vendor pseudo-elements, styled
 * via arbitrary variants with Echoes tokens as CSS custom properties. Classes are written in full
 * so Tailwind can scan them.
 */
const PROGRESS_CLASS_NAME = [
  'sw:h-2 sw:w-full sw:appearance-none sw:overflow-hidden sw:rounded-pill sw:border-none',
  'sw:bg-(--progress-track)',
  'sw:[&::-webkit-progress-bar]:bg-(--progress-track)',
  'sw:[&::-webkit-progress-value]:rounded-pill',
  'sw:[&::-webkit-progress-value]:bg-(--progress-fill)',
  'sw:[&::-moz-progress-bar]:rounded-pill',
  'sw:[&::-moz-progress-bar]:bg-(--progress-fill)',
].join(' ');

const PROGRESS_STYLE = {
  '--progress-fill': cssVar('color-charts-categorical-1'),
  '--progress-track': cssVar('color-background-neutral-subtle-default'),
} as CSSProperties;

interface Props {
  ariaLabel: string;
  max: number;
  value: number;
}

export function RunProgressBar({ ariaLabel, max, value }: Readonly<Props>) {
  return (
    <progress
      aria-label={ariaLabel}
      className={PROGRESS_CLASS_NAME}
      max={Math.max(max, 1)}
      style={PROGRESS_STYLE}
      value={value}
    />
  );
}
