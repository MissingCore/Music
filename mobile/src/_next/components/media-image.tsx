// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { usePreferenceStore } from "~/stores/Preference/store";
import { useTheme } from "~/_next/context/theme-context";

import { getImageUri } from "~/lib/file-system";
import { cn } from "~/_next/shared/modules/theme/utils";
import type { ImageProps } from "./primitives/image";
import { Image } from "./primitives/image";

const Placeholders = {
  music: require("~/_next/resources/music-glyph.png"),
  face: require("~/_next/resources/face-glyph.png"),
} as const;

export type Placeholder = keyof typeof Placeholders;

export interface MediaImageProps extends Omit<ImageProps, "source"> {
  src: string | null;
  fallback?: Placeholder;
}

export function MediaImage(props: MediaImageProps) {
  const { surfaceVariant, placeholder } = useTheme().colors;
  const squareArtwork = usePreferenceStore((s) => s.squareArtwork);

  return (
    <Image
      {...props}
      source={getImageUri(props.src)}
      placeholder={
        props.placeholder ??
        (props.fallback ? Placeholders[props.fallback] : undefined)
      }
      contentFit={props.contentFit ?? (squareArtwork ? "cover" : "contain")}
      placeholderContentFit={props.placeholderContentFit ?? "cover"}
      className={cn("size-full", props.className)}
      style={[
        {
          backgroundColor: surfaceVariant,
          tintColor: props.src === null ? placeholder : undefined,
        },
        props.style,
      ]}
    />
  );
}
