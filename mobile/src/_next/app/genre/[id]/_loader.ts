// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useQuery } from "@tanstack/react-query";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";
import { q } from "~/_next/data/key-store";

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
