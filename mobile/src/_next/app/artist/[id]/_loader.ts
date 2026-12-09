// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";

export function artistQuery(id: string) {
  return queryOptions({
    queryKey: q.artist.detail(id),
    queryFn: () => LocalMediaAdapter.artist.get(id),
  });
}

export function useArtist(id: string) {
  return useSuspenseQuery(artistQuery(id));
}
