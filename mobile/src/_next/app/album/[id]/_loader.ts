// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";

export function albumQuery(id: string) {
  return queryOptions({
    queryKey: q.album.detail(id),
    queryFn: () => LocalMediaAdapter.album.get(id),
  });
}

export function useAlbum(id: string) {
  return useSuspenseQuery(albumQuery(id));
}
