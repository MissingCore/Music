// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { colord } from "colord";
import { useMemo } from "react";
import { View } from "react-native";

import { getImageUri } from "~/lib/file-system";
import { MediaOverlayProvider } from "~/_next/features/media/modules/overlay";
import { useDimmedImageColor } from "~/_next/shared/hooks/use-dimmed-image-color";
import { ThemeProvider } from "~/_next/shared/modules/theme";
import type { HexColor } from "~/_next/shared/modules/theme/types";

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
      secondaryBackground: mixes[1],
      tertiaryBackground: mixes[3],
      label: "#FFFFFF",
      ...(accent ? { accent } : {}),
      placeholder: "#FFFFFF",
    } as const;
  }, [backgroundColor]);

  return (
    <ThemeProvider scheme="dark" colors={AdaptiveTheme}>
      <MediaOverlayProvider>
        <View style={{ backgroundColor }} className="grow">
          {props.children}
        </View>
      </MediaOverlayProvider>
    </ThemeProvider>
  );
}
