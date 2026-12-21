// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { isSystemDarkMode } from "@missingcore/native-utils/color";

import type {
  DefaultTheme,
  FixedColorRole,
  FontSize,
  HexColor,
  Theme,
} from "./types";

//#region Fonts
export const FONT_FAMILY = {
  NDot: { regular: "Ndot-77_JP_Extended", bold: "Ndot-77_JP_Extended" },
  NType: { regular: "NType82-Regular", bold: "NType82-Headline" },
  Geist: { regular: "Geist-Regular", bold: "Geist-Medium" },
  "Geist Mono": { regular: "GeistMono-Regular", bold: "GeistMono-Medium" },
  System: { regular: "System", bold: "System" },
} as const;

export const FONT_SIZE = {
  largeTitle: 34,
  title1: 24,
  title2: 20,
  body: 17,
  callout: 15,
  footnote: 13,
  caption1: 12,
  caption2: 11,
} as const satisfies Record<FontSize, number>;
//#endregion

//#region Theme
const FIXED_COLORS: Record<FixedColorRole, HexColor> = {
  dangerBackground: "#C8102E",
  dangerLabel: "#FFFFFF",
};

const LIGHT_THEME: Theme = {
  scheme: "light",
  colors: {
    ...FIXED_COLORS,

    background: "#F2F2F2",
    secondaryBackground: "#FFFFFF",
    tertiaryBackground: "#D9D9D9",
    tertiaryBackgroundAlpha: "#D9D9D9BF", // 75% Opacity

    label: "#000000",
    secondaryLabel: "#000000BF", // 75% Opacity
    placeholderText: "#1C1C1C4D", // 30% opacity

    separator: "#1C1C1C4D", // 30% opacity

    accent: "#D71921",
    secondaryAccent: "#FFC700",

    placeholder: "#FFFFFF",
  },
  fonts: {
    accent: "NType",
    primary: "Geist",
  },
};

const DARK_THEME: Theme = {
  scheme: "dark",
  colors: {
    ...FIXED_COLORS,

    background: "#000000",
    secondaryBackground: "#1C1C1C",
    tertiaryBackground: "#292929",
    tertiaryBackgroundAlpha: "#292929BF", // 75% Opacity

    label: "#FFFFFF",
    secondaryLabel: "#FFFFFFBF", // 75% Opacity
    placeholderText: "#E3E3E34D", // 30% opacity

    separator: "#E3E3E34D", // 30% opacity

    accent: "#D71921",
    secondaryAccent: "#FFC700",

    placeholder: "#FFFFFF",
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
