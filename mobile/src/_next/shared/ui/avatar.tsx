// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { Config } from "../config";

import type { ImageProps } from "./_primitives/image";
import { Image } from "./_primitives/image";
import { useTheme } from "../modules/theme";
import { cn } from "../modules/theme/utils";

const Placeholders = {
  music: require("~/_next/shared/resources/music-glyph.png"),
  face: require("~/_next/shared/resources/face-glyph.png"),
  folder: require("~/_next/shared/resources/folder.png"),
} as const;

export type Placeholder = keyof typeof Placeholders;

export interface AvatarProps extends Omit<ImageProps, "source"> {
  src: string | null;
  fallback?: Placeholder;
}

export function Avatar(props: AvatarProps) {
  const { tertiaryBackground, placeholder } = useTheme().colors;
  return (
    <Image
      {...props}
      source={Config.getImageUri(props.src)}
      placeholder={
        props.placeholder ??
        (props.fallback ? Placeholders[props.fallback] : undefined)
      }
      contentFit={
        props.contentFit ?? (Config.containImage ? "contain" : "cover")
      }
      placeholderContentFit={props.placeholderContentFit ?? "cover"}
      className={cn("size-full", props.className)}
      style={[
        {
          backgroundColor: tertiaryBackground,
          tintColor: props.src === null ? placeholder : undefined,
        },
        props.style,
      ]}
    />
  );
}
