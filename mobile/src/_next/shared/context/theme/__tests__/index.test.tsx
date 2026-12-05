// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { renderHook } from "@testing-library/react-native";
import { colord } from "colord";

import { adjustLightness, withAlpha } from "~/_next/shared/utils/color";
import { ThemeProvider, useTheme, useColor } from "../index";
import { THEMES } from "../tokens";

const BLUE = "#0000FF";
const TINTED_BLUE = adjustLightness(colord(BLUE), 11).toHex();
const PURPLE = "#9D00FF";

describe("useTheme", () => {
  test("returns the default system theme", async () => {
    const { result } = await renderHook(() => useTheme());

    expect(result.current).toEqual(THEMES.system);
  });

  test("applies a partial theme override", async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ThemeProvider
          scheme="light"
          colors={{ accent: PURPLE }}
          fonts={{ accent: "NDot" }}
        >
          {children}
        </ThemeProvider>
      ),
    });

    expect(result.current).toEqual({
      scheme: "light",
      colors: { ...THEMES.system.colors, accent: PURPLE },
      fonts: { ...THEMES.system.fonts, accent: "NDot" },
    });
  });

  test("uses the nearest override and inherits parent colors", async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ThemeProvider
          scheme="dark"
          colors={{ accent: PURPLE, secondaryAccent: PURPLE }}
          fonts={{ accent: "Geist Mono", primary: "System" }}
        >
          <ThemeProvider
            scheme="light"
            colors={{ accent: BLUE }}
            fonts={{ accent: "NDot" }}
          >
            {children}
          </ThemeProvider>
        </ThemeProvider>
      ),
    });

    expect(result.current).toEqual({
      scheme: "light",
      colors: {
        ...THEMES.system.colors,
        accent: BLUE,
        secondaryAccent: PURPLE,
      },
      fonts: { accent: "NDot", primary: "System" },
    });
  });

  test("derived colors are re-calculated if base color changes", async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ThemeProvider colors={{ label: BLUE }}>{children}</ThemeProvider>
      ),
    });

    expect(result.current).toEqual({
      ...THEMES.system,
      colors: {
        ...THEMES.system.colors,
        label: BLUE,
        secondaryLabel: withAlpha(TINTED_BLUE, 0.6),
        placeholderText: withAlpha(TINTED_BLUE, 0.3),
        separator: withAlpha(TINTED_BLUE, 0.3),
      },
    });
  });
});

describe("useColor", () => {
  test("returns the default background color", async () => {
    const { result } = await renderHook(() => useColor("background"));

    expect(result.current).toBe(THEMES.system.colors.background);
  });

  test("returns a provided hex color", async () => {
    const { result } = await renderHook(() => useColor(PURPLE));

    expect(result.current).toBe(PURPLE);
  });

  test("uses the provider's color override", async () => {
    const { result } = await renderHook(() => useColor("accent"), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ThemeProvider colors={{ accent: PURPLE }}>{children}</ThemeProvider>
      ),
    });

    expect(result.current).toBe(PURPLE);
  });
});
