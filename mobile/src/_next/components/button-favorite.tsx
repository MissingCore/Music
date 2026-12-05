// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";
import { q } from "~/_next/data/key-store";

import { mutateGuard } from "~/lib/react-query";
import { FavoritesPlaylistKey } from "~/_next/constants/media";
import { IconButton } from "~/_next/shared/ui/button/icon-button";

export function TrackFavoriteButton({ id }: { id: string }) {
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
