// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { NavigationBar } from "@zoontek/react-native-navigation-bar";
import { colord } from "colord";
import { createContext, use, useMemo } from "react";
import { StatusBar } from "react-native";

import { THEMES } from "./tokens";
import type {
  AppColor,
  ColorRole,
  ColorScheme,
  HexColor,
  Theme,
} from "./types";
import { adjustLightness, isHexColor, withAlpha } from "../../utils/color";
import type { DeepRequired } from "../../utils/types";

const ThemeContext = createContext<Theme>(THEMES.system);

interface ThemeProviderProps {
  children: React.ReactNode;
  scheme?: ColorScheme;
  colors?: Partial<Record<ColorRole, HexColor>>;
  fonts?: Partial<Theme["fonts"]>;
}

export function ThemeProvider({
  children,
  scheme,
  colors,
  fonts,
}: ThemeProviderProps) {
  const parentTheme = use(ThemeContext);
  const mergedTheme = useMemo(() => {
    const mergedColors = { ...parentTheme.colors, ...colors };
    const tintedLabelColor = adjustLightness(colord(mergedColors.label), 11);

    return {
      scheme: scheme ?? parentTheme.scheme,
      colors: {
        ...mergedColors,
        tertiaryBackgroundAlpha: withAlpha(
          mergedColors.tertiaryBackground,
          0.75,
        ),
        secondaryLabel: withAlpha(mergedColors.label, 0.75),
        placeholderText: withAlpha(tintedLabelColor.toHex(), 0.3),
        separator: withAlpha(tintedLabelColor.toHex(), 0.3),
      },
      fonts: {
        ...parentTheme.fonts,
        ...fonts,
      },
    };
  }, [parentTheme, scheme, colors, fonts]);

  const decorationColor = mergedTheme.scheme === "light" ? "dark" : "light";

  return (
    <ThemeContext value={mergedTheme}>
      <StatusBar barStyle={`${decorationColor}-content`} />
      <NavigationBar barStyle={`${decorationColor}-content`} />
      {children}
    </ThemeContext>
  );
}

export function RootThemeProvider(props: DeepRequired<ThemeProviderProps>) {
  return <ThemeProvider {...props} />;
}

//#region Hooks
export function useTheme() {
  return use(ThemeContext);
}

/**
 * Returns the specified hex color from either the provided hex color or
 * color role. Defaults to `text`.
 */
export function useColor(color: AppColor) {
  const colors = use(ThemeContext).colors;
  return isHexColor(color) ? color : colors[color];
}
//#endregion
