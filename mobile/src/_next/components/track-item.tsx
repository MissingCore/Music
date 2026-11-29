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
import { AnimatedBars } from "./animated-bars";
import type { ImageListItemProps } from "./image-item";
import { ImageListItem } from "./image-item";

export interface TrackItemProps extends Omit<ImageListItemProps, "fallback"> {
  id: string;
}

export function TrackItem({ id, Leading, ...props }: TrackItemProps) {
  const backgroundColor = useColor("surface");
  const source = usePlayFromSource();
  const isActiveTrack = usePlaybackStore(
    (s) =>
      arePlayFromSourceEqual(s.playingFrom, source) && s.activeTrack?.id === id,
  );

  const LeadingSlot = useMemo(
    () => (isActiveTrack ? <PlayingIndicator /> : Leading),
    [Leading, isActiveTrack],
  );

  const style = useMemo(() => {
    const mergedStyles = { ...props.style };
    if (isActiveTrack)
      mergedStyles.backgroundColor = withAlpha(backgroundColor, 0.15);
    return mergedStyles;
  }, [props.style, backgroundColor, isActiveTrack]);

  return <ImageListItem {...props} Leading={LeadingSlot} style={style} />;
}

function PlayingIndicator() {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  return <AnimatedBars active={isPlaying} />;
}
