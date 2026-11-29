// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useMemo } from "react";

import { usePlaybackStore } from "~/stores/Playback/store";
import {
  arePlayFromSourceEqual,
  usePlayFromSource,
} from "~/_next/context/play-from-context";
import { useColor } from "~/_next/context/theme-context";

import { withAlpha } from "~/_next/utils/color";
import type { ImageItemProps } from "./image-item";
import { ImageListItem } from "./image-item";

export interface TrackItemProps extends ImageItemProps {
  id: string;
}

export function TrackItem({ id, ...props }: TrackItemProps) {
  const backgroundColor = useColor("surface");
  const source = usePlayFromSource();
  const isActiveTrack = usePlaybackStore(
    (s) =>
      arePlayFromSourceEqual(s.playingFrom, source) && s.activeTrack?.id === id,
  );

  const style = useMemo(() => {
    const mergedStyles = { ...props.style };
    if (isActiveTrack)
      mergedStyles.backgroundColor = withAlpha(backgroundColor, 0.15);
    return mergedStyles;
  }, [props.style, backgroundColor, isActiveTrack]);

  return <ImageListItem {...props} style={style} />;
}
