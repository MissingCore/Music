// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { colord } from "colord";
import { useMemo } from "react";
import { View } from "react-native";

import { ThemeProvider } from "~/_next/context/theme-context";
import { useDimmedImageColor } from "~/_next/hooks/use-dimmed-image-color";

import { getImageUri } from "~/lib/file-system";
import type { HexColor } from "~/_next/constants/theme";
import { SharedInstanceUIProvider } from "./shared-instance-ui";

interface AdaptiveLayoutProps {
  artwork: string | null | undefined;
  children: React.ReactNode;
}

/** Generates custom theme based on "primary" artwork on screen. */
export function AdaptiveLayout(props: AdaptiveLayoutProps) {
  const backgroundColor = useDimmedImageColor(getImageUri(props.artwork));
  const AdaptiveTheme = useMemo(() => {
    const asColord = colord(backgroundColor);
    const brighten = asColord.lighten(0.15);
    const mixes = asColord[asColord.toHsl().l < 10 ? "tints" : "shades"](7).map(
      (c) => c.toHex() as HexColor,
    );
    const accent = brighten
      .harmonies("complementary")
      .map((c) => c.toHex() as HexColor)
      .filter((c) => c !== brighten.toHex())[0];
    return {
      background: backgroundColor,
      surface: mixes[1],
      surfaceVariant: mixes[3],
      text: "#FFFFFF",
      ...(accent ? { accent } : {}),
      placeholder: "#FFFFFF",
    } as const;
  }, [backgroundColor]);

  return (
    <ThemeProvider scheme="dark" colors={AdaptiveTheme}>
      <SharedInstanceUIProvider>
        <View style={{ backgroundColor }} className="grow">
          {props.children}
        </View>
      </SharedInstanceUIProvider>
    </ThemeProvider>
  );
}
