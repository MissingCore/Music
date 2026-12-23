// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

//#region Colors
export type HexColor = `#${string}`;

export type ColorScheme = "light" | "dark";
export type DefaultTheme = ColorScheme | "system";

export type ColorRole =
  | "background"
  | "secondaryBackground"
  | "tertiaryBackground"
  | "label"
  | "accent"
  | "secondaryAccent"
  | "placeholder";
export type DerivedColorRole =
  | "tertiaryBackgroundAlpha"
  | "secondaryLabel"
  | "placeholderText"
  | "separator";
export type FixedColorRole = "dangerBackground" | "dangerLabel";

export type AppColor = ColorRole | DerivedColorRole | FixedColorRole | HexColor;
export type ThemeColors = Record<
  ColorRole | DerivedColorRole | FixedColorRole,
  HexColor
>;
//#endregion

//#region Fonts
export type FontSize =
  | "largeTitle"
  | "title1"
  | "title2"
  | "body"
  | "callout"
  | "footnote"
  | "caption1"
  | "caption2";

export type BundledFont = "NDot" | "NType" | "Geist" | "Geist Mono" | "System";
export type CustomFont = { id: string; name: string; uri: string };

export type Font = BundledFont | CustomFont;
//#endregion

//#region Theme
export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  fonts: { accent: Font; primary: Font };
}
//#endregion
