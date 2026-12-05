// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

import {
  getFileName,
  removeFileExtension,
  toLowerCase,
} from "~/_next/shared/utils/string";
import { FONT_FAMILY, FONT_SIZE } from "./tokens";
import type { BundledFont, Font } from "./types";

//#region Font
export function getFont(
  font: Font,
  options?: { bold?: boolean; headline?: boolean },
) {
  let usedFont = font as BundledFont;
  if (typeof font === "object") {
    const fontName = removeFileExtension(getFileName(font.uri) ?? "");
    if (!!fontName) return fontName;
    usedFont = options?.headline ? "NType" : "Geist";
  }

  const fontCode =
    usedFont === "Geist Mono" ? "geistMono" : toLowerCase(usedFont);

  if ((options?.headline || options?.bold) && font === "NType") {
    return FONT_FAMILY.ntypeHeadline;
  } else if (
    options?.bold &&
    (fontCode === "geist" || fontCode === "geistMono")
  ) {
    return FONT_FAMILY[`${fontCode}Medium`];
  }

  return FONT_FAMILY[fontCode];
}
//#endregion

//#region Tailwind
const customTwMerge = extendTailwindMerge({
  override: {
    theme: {
      color: ["transparent"],
    },
    classGroups: {
      "font-family": [{ font: Object.keys(FONT_FAMILY) }],
      "font-size": [{ text: Object.keys(FONT_SIZE) }],
    },
  },
});

/** Combines any number of Tailwind classes nicely. */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}
//endregion
