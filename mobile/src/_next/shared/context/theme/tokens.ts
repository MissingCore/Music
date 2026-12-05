// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { isSystemDarkMode } from "@missingcore/native-utils";

import type { DefaultTheme, FontSize, Theme } from "./types";

//#region Fonts
export const FONT_FAMILY = {
  NDot: { regular: "Ndot-77_JP_Extended", bold: "Ndot-77_JP_Extended" },
  NType: { regular: "NType82-Regular", bold: "NType82-Headline" },
  Geist: { regular: "Geist-Regular", bold: "Geist-Medium" },
  "Geist Mono": { regular: "GeistMono-Regular", bold: "GeistMono-Medium" },
  System: { regular: "System", bold: "System" },
} as const;

export const FONT_SIZE = {
  "large-title": 34,
  "title-1": 24,
  "title-2": 20,
  body: 17,
  callout: 15,
  footnote: 13,
  "caption-1": 12,
  "caption-2": 11,
} as const satisfies Record<FontSize, number>;
//#endregion

//#region Theme
const LIGHT_THEME: Theme = {
  scheme: "light",
  colors: {
    background: "#F2F2F2",
    secondaryBackground: "#FFFFFF",
    tertiaryBackground: "#D9D9D9",
    tertiaryBackgroundAlpha: "#D9D9D999", // 60% opacity

    label: "#000000",
    secondaryLabel: "#1C1C1C99", // 60% opacity
    placeholderText: "#1C1C1C4D", // 30% opacity

    separator: "#1C1C1C4D", // 30% opacity

    accent: "#D71921",
    secondaryAccent: "#FFC700",
  },
  fonts: {
    accent: "NType",
    primary: "Geist",
  },
};

const DARK_THEME: Theme = {
  scheme: "dark",
  colors: {
    background: "#000000",
    secondaryBackground: "#1C1C1C",
    tertiaryBackground: "#292929",
    tertiaryBackgroundAlpha: "#29292999", // 60% opacity

    label: "#FFFFFF",
    secondaryLabel: "#E3E3E399", // 60% opacity
    placeholderText: "#E3E3E34D", // 30% opacity

    separator: "#E3E3E34D", // 30% opacity

    accent: "#D71921",
    secondaryAccent: "#FFC700",
  },
  fonts: {
    accent: "NType",
    primary: "Geist",
  },
};

export const THEMES: Record<DefaultTheme, Theme> = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
  system: isSystemDarkMode ? DARK_THEME : LIGHT_THEME,
};
//#endregion
