// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";

export function playlistQuery(id: string) {
  return queryOptions({
    queryKey: q.playlist.detail(id),
    queryFn: () => LocalMediaAdapter.playlist.get(id),
    select: ({ tracks, ...rest }) => ({
      ...rest,
      tracks: tracks.map((track) => ({
        ...track,
        artistStr: track.artists !== null ? track.artists.join(", ") : null,
      })),
    }),
  });
}

export function usePlaylist(id: string) {
  return useSuspenseQuery(playlistQuery(id));
}
