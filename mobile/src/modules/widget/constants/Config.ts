// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type {
  CustomizableWidgetName,
  WidgetConfig,
  WidgetConfigColors,
} from "../types";

export const CUSTOMIZABLE_COLORS: Record<
  CustomizableWidgetName,
  WidgetConfigColors[]
> = {
  NowPlaying: [
    "bgColor",
    "textColor",
    "activeColor",
    "onActiveColor",
    "inactiveColor",
    "onInactiveColor",
  ],
  ResizableNowPlaying: [
    "bgColor",
    "textColor",
    "mutedTextColor",
    "activeColor",
    "onActiveColor",
    "inactiveColor",
    "onInactiveColor",
  ],
  SkinnyNowPlaying: ["bgColor", "textColor", "inactiveColor"],
};

export const WIDGET_THEME: Record<"light" | "dark", WidgetConfig> = {
  light: {
    transparent: false,

    bgColor: "#F1F0F7",
    textColor: "#1A1B21",
    mutedTextColor: "#606060",

    activeColor: "#D71921",
    onActiveColor: "#FEFBFF",
    inactiveColor: "#323232",
    onInactiveColor: "#FEFBFF",
  },
  dark: {
    transparent: false,

    bgColor: "#1A1B21",
    textColor: "#FEFBFF",
    mutedTextColor: "#ADADAD",

    activeColor: "#D71921",
    onActiveColor: "#FEFBFF",
    inactiveColor: "#323232",
    onInactiveColor: "#FEFBFF",
  },
};

export const DEFAULT_WIDGET_CONFIG = WIDGET_THEME.dark;
