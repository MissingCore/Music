// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import { Config } from "../config";

import type { SupportedIconName } from "./_primitives/icon";
import { Icon } from "./_primitives/icon";
import type { ImageProps } from "./_primitives/image";
import { Image } from "./_primitives/image";
import { useTheme } from "../modules/theme";
import { cn } from "../modules/theme/utils";

export interface AvatarProps extends Pick<ImageProps, "contentFit"> {
  src: string | null;
  fallback?: SupportedIconName;
  className?: string;
}

export function Avatar({ src, fallback, contentFit, className }: AvatarProps) {
  const { tertiaryBackground } = useTheme().colors;
  return (
    <View
      className={cn(
        "size-full items-center justify-center overflow-hidden",
        className,
      )}
      style={{ backgroundColor: tertiaryBackground }}
    >
      {src ? (
        <Image
          source={Config.getImageUri(src)}
          contentFit={contentFit ?? (Config.containImage ? "contain" : "cover")}
          className="size-full"
        />
      ) : fallback ? (
        <Icon
          name={fallback}
          size={fallback.startsWith("glyph") ? "100%" : "50%"}
          color="placeholder"
        />
      ) : undefined}
    </View>
  );
}
