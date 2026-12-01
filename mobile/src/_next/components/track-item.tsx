// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";
import { q } from "~/_next/data/key-store";

import { usePlaybackStore } from "~/stores/Playback/store";
import { Queue } from "~/stores/Playback/actions";
import { usePreferenceStore } from "~/stores/Preference/store";
import {
  arePlayFromSourceEqual,
  usePlayFromSource,
} from "~/_next/context/play-from-context";
import { useColor } from "~/_next/context/theme-context";

import { useSharedInstanceUI } from "~/_next/navigation/layout/shared-instance-ui";

import { mutateGuard } from "~/lib/react-query";
import { FavoritesPlaylistKey } from "~/_next/constants/media";
import { withAlpha } from "~/_next/utils/color";
import {
  multiSelectStore,
  useMultiSelectStore,
} from "~/_next/modules/multi-select/store";
import { Pressable } from "./primitives/pressable";
import { AnimatedBars } from "./animated-bars";
import { IconButton } from "./button-icon";
import type { ImageListItemProps } from "./image-item";
import { ImageListItem } from "./image-item";

export interface TrackItemProps extends Omit<
  ImageListItemProps,
  "fallback" | "Trailing"
> {
  id: string;
}

export function TrackItem({ id, onPress, Leading, ...props }: TrackItemProps) {
  const backgroundColor = useColor("surface");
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
    if (isSelected || (isActiveTrack && !isMultiSelectActive))
      mergedStyles.backgroundColor = withAlpha(backgroundColor, 0.5);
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

function TrackActions(props: { id: string; name: string }) {
  const { t } = useTranslation();
  const quickAddQueue = usePreferenceStore((s) => s.quickAddQueue);
  const quickFavorite = usePreferenceStore((s) => s.quickFavorite);
  const { presentTrack } = useSharedInstanceUI();

  //? Outer pressable is to prevent touch propagation to parent pressable due to
  //? the icons not taking up the full height.
  return (
    <Pressable className="h-full flex-row items-center">
      {quickFavorite && <TrackFavoriteButton id={props.id} />}
      {quickAddQueue && (
        <IconButton
          icon="list-start"
          accessibilityLabel={t("feat.queue.extra.playNext")}
          onPress={() => Queue.add(props)}
        />
      )}
      <IconButton
        icon="more-2"
        accessibilityLabel={t("template.entrySeeMore", { name: props.name })}
        onPress={() => presentTrack(props.id)}
      />
    </Pressable>
  );
}

//#region Favorite Button
function TrackFavoriteButton({ id }: { id: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q.track.isFavorite(id),
    queryFn: () => LocalMediaAdapter.track.isFavorite(id),
  });
  const toggleFavoriteStatus = useMutation({
    mutationFn: () =>
      LocalMediaAdapter.playlist.toggleTrack({
        playlistName: FavoritesPlaylistKey,
        trackId: id,
      }),
    onSuccess: () => {
      //! FIXME: Query invalidation is currently "incomplete".
      queryClient.invalidateQueries({ queryKey: q.track.detail(id) });
    },
  });

  const status = favoriteStatus ?? false;
  const isFav = toggleFavoriteStatus.isPending ? !status : status;

  return (
    <IconButton
      icon={isFav ? "star-filled" : "star"}
      accessibilityLabel={t(`term.${isFav ? "unF" : "f"}avorite`)}
      onPress={() => mutateGuard(toggleFavoriteStatus)}
    />
  );
}
//#endregion

function PlayingIndicator() {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  return <AnimatedBars active={isPlaying} />;
}
