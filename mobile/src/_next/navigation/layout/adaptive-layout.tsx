// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { colord } from "colord";
import { useMemo } from "react";
import { View } from "react-native";

import { ThemeProvider } from "~/_next/context/theme-context";
import { useDimmedImageColor } from "~/_next/hooks/use-dimmed-image-color";

import { getImageUri } from "~/lib/file-system";
import type { HexColor } from "~/_next/constants/theme";
import { adjustLightness } from "~/_next/utils/color";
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
    return {
      background: backgroundColor,
      surface: adjustLightness(asColord).toHex() as HexColor,
      surfaceVariant: adjustLightness(asColord, 15).toHex() as HexColor,
      text: "#FFFFFF",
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
