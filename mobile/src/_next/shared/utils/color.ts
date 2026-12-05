// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { Colord } from "colord";
import { colord } from "colord";

//? Define type here to reduce likelihood of unintentionally adding circular dependencies.
type HexColor = `#${string}`;

/**
 * Converts color to HSL and adjusts the lightness.
 *
 * Enforce a minimum lightness for dark colors by populating the 3rd argument.
 */
export function adjustLightness(color: Colord, amount = 10, minLightness = 0) {
  const { h, s, l } = color.toHsl();
  let nextLightness = l > 50 ? l - amount : l + amount;
  if (l <= 50 && nextLightness < minLightness) nextLightness = minLightness;
  return colord({ h, s, l: nextLightness });
}

/**
 * Converts color to HSL and prevents `l` from going above a threshold.
 */
export function clampLightness(color: Colord, to = 75) {
  const { h, s, l } = color.toHsl();
  return l > to ? colord({ h, s, l: to }) : color;
}

export function isHexColor(value?: string): value is HexColor {
  return (
    value !== undefined && value.startsWith("#") && colord(value).isValid()
  );
}

export function withAlpha(color: string, alpha: number): HexColor {
  return colord(color).alpha(alpha).toHex().toUpperCase() as HexColor;
}
