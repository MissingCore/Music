// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useQuery } from "@tanstack/react-query";

import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";

export function useGenre(id: string) {
  return useQuery({
    queryKey: q.genre.detail(id),
    queryFn: () => LocalMediaAdapter.genre.get(id),
    select: ({ topTracks, ...rest }) => ({
      ...rest,
      topTracks: topTracks.map((track) => ({
        ...track,
        artistStr: track.artists !== null ? track.artists.join(", ") : null,
      })),
    }),
  });
}
