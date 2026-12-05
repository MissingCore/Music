// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

import { getFileName, removeFileExtension } from "~/_next/shared/utils/string";
import { FONT_FAMILY, FONT_SIZE } from "./tokens";
import type { BundledFont, Font } from "./types";

//#region Font
export function getFont(
  font: Font,
  options?: {
    bold?: boolean;
    /** Determines the font fallback strategy. */
    headline?: boolean;
  },
) {
  const bold = options?.bold ?? false;
  const headline = options?.headline ?? false;
  let usedFont = font as BundledFont;

  if (typeof font === "object") {
    const fontName = removeFileExtension(getFileName(font.uri) ?? "");
    if (!!fontName) return fontName;
    usedFont = headline ? "NType" : "Geist";
  }

  if (usedFont === "NType" && headline) return FONT_FAMILY.NType.bold;
  return FONT_FAMILY[usedFont][bold ? "bold" : "regular"];
}
//#endregion

//#region Tailwind
const customTwMerge = extendTailwindMerge({
  override: {
    theme: {
      color: ["transparent"],
    },
    classGroups: {
      "font-size": [{ text: Object.keys(FONT_SIZE) }],
    },
  },
});

/** Combines any number of Tailwind classes nicely. */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}
//endregion
