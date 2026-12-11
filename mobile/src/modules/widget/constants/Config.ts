// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { WidgetConfig } from "../types";

export const WIDGET_THEME: Record<"light" | "dark", WidgetConfig> = {
  light: {
    transparent: false,

    bgColor: "##F1F0F7",
    textColor: "#1A1B21",
    mutedTextColor: "#606060",

    activeColor: "#D71921",
    onActiveColor: "#1A1B21",
    inactiveColor: "#323232",
    onInactiveColor: "#1A1B21",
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
