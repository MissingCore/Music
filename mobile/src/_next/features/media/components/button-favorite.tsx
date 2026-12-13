// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { usePreferenceStore } from "~/stores/Preference/store";

import { mutateGuard } from "~/lib/react-query";
import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import {
  BlurIconButton,
  IconButton,
} from "~/_next/shared/ui/button/icon-button";
import { FavoritesPlaylistKey } from "../tokens";

export function AlbumFavoriteButton({ id }: { id: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q.album.isFavorite(id),
    queryFn: () => LocalMediaAdapter.album.isFavorite(id),
  });
  const toggleFavoriteStatus = useMutation({
    mutationFn: (currStatus: boolean) =>
      LocalMediaAdapter.album.update(id, { isFavorite: !currStatus }),
    onSuccess: () => {
      //! FIXME: Query invalidation is currently "incomplete".
      queryClient.invalidateQueries({ queryKey: q.album.isFavorite(id) });
    },
  });

  const status = favoriteStatus ?? false;
  const isFav = toggleFavoriteStatus.isPending ? !status : status;

  return (
    <BlurIconButton
      icon={isFav ? "star-filled" : "star"}
      accessibilityLabel={t(`term.${isFav ? "unF" : "f"}avorite`)}
      onPress={() => mutateGuard(toggleFavoriteStatus, isFav)}
      size="lg"
    />
  );
}

export function TrackFavoriteButton({ id }: { id: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q.track.isFavorite(id),
    queryFn: () => LocalMediaAdapter.track.isFavorite(id),
  });
  const insertAtEnd = usePreferenceStore((s) => s.insertAtEndOfPlaylist);
  const toggleFavoriteStatus = useMutation({
    mutationFn: () =>
      LocalMediaAdapter.playlist.toggleTrack(
        { playlistName: FavoritesPlaylistKey, trackId: id },
        insertAtEnd,
      ),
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
