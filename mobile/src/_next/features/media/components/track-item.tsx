// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { colord } from "colord";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { usePlaybackStore } from "~/stores/Playback/store";
import { Queue } from "~/stores/Playback/actions";
import { usePreferenceStore } from "~/stores/Preference/store";

import {
  multiSelectStore,
  useMultiSelectStore,
} from "~/_next/features/multi-select/store";
import { useColor } from "~/_next/shared/modules/theme";
import { Pressable } from "~/_next/shared/ui/_primitives/pressable";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import type { ImageListItemProps } from "~/_next/shared/ui/image-item";
import { ImageListItem } from "~/_next/shared/ui/image-item";
import { adjustLightness } from "~/_next/shared/utils/color";
import { AnimatedBars } from "./animated-bars";
import { TrackFavoriteButton } from "./button-favorite";
import { useMediaOverlayStore } from "../modules/overlay/store";
import { usePlayFromSource } from "../modules/play-from";
import { arePlayFromSourceEqual } from "../modules/play-from/utils";

export interface TrackItemProps extends Omit<
  ImageListItemProps,
  "fallback" | "Trailing"
> {
  id: string;
}

export function TrackItem({ id, onPress, Leading, ...props }: TrackItemProps) {
  const backgroundColor = useColor("background");
  const source = usePlayFromSource();
  const isActiveTrack = usePlaybackStore(
    (s) =>
      arePlayFromSourceEqual(s.playingFrom, source) && s.activeTrack?.id === id,
  );
  const isMultiSelectActive = useMultiSelectStore((s) => s.active);
  const isSelected = useMultiSelectStore((s) => s.selected.has(id));

  const normalActions = useMemo(
    () =>
      ({
        onPress,
        onLongPress: () => multiSelectStore.setState({ active: true }),
        Trailing: <TrackActions id={id} name={props.label} />,
      }) satisfies Partial<ImageListItemProps>,
    [id, onPress, props.label],
  );

  const multiSelectActions = useMemo(
    () =>
      ({
        //* This will get triggered after releasing long-press action on
        //* track to enable multi-select.
        onPress: () =>
          multiSelectStore.setState((prev) => {
            const updatedSet = new Set(prev.selected);
            if (updatedSet.has(id)) updatedSet.delete(id);
            else updatedSet.add(id);
            return { active: updatedSet.size > 0, selected: updatedSet };
          }),
      }) satisfies Partial<ImageListItemProps>,
    [id],
  );

  const LeadingSlot = useMemo(
    () => (isActiveTrack ? <PlayingIndicator /> : Leading),
    [Leading, isActiveTrack],
  );

  const style = useMemo(() => {
    const mergedStyles = { ...props.style };
    if (isSelected || (isActiveTrack && !isMultiSelectActive)) {
      mergedStyles.backgroundColor = adjustLightness(
        colord(backgroundColor),
        undefined,
        25,
      )
        .alpha(0.4)
        .toHex();
    }
    return mergedStyles;
  }, [
    props.style,
    backgroundColor,
    isActiveTrack,
    isMultiSelectActive,
    isSelected,
  ]);

  return (
    <ImageListItem
      {...props}
      {...(isMultiSelectActive ? multiSelectActions : normalActions)}
      Leading={LeadingSlot}
      style={style}
    />
  );
}

export function TrackActions(props: { id: string; name: string }) {
  const { t } = useTranslation();
  const quickAddQueue = usePreferenceStore((s) => s.quickAddQueue);
  const quickFavorite = usePreferenceStore((s) => s.quickFavorite);
  const presentTrack = useMediaOverlayStore((s) => s.presentTrack);

  //? Outer pressable is to prevent touch propagation to parent pressable due to
  //? the icons not taking up the full height.
  return (
    <Pressable className="h-full flex-row items-center">
      {quickFavorite && <TrackFavoriteButton id={props.id} />}
      {quickAddQueue && (
        <IconButton
          icon="arrow-bar-to-up"
          aria-label={t("feat.queue.extra.playNext")}
          onPress={() => Queue.add(props)}
        />
      )}
      <IconButton
        icon="dots-vertical-filled"
        aria-label={t("template.entrySeeMore", { name: props.name })}
        onPress={() => presentTrack(props.id)}
      />
    </Pressable>
  );
}

function PlayingIndicator() {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  return <AnimatedBars active={isPlaying} />;
}
