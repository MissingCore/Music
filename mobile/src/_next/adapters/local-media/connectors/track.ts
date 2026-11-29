// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { db } from "~/db";

import { FavoritesPlaylistKey } from "~/_next/constants/media";

export const LocalMediaTrackConnector = {
  async isFavorite(id: string) {
    const exists = await db.query.tracksToPlaylists.findFirst({
      where: (fields, { and, eq }) =>
        and(
          eq(fields.playlistName, FavoritesPlaylistKey),
          eq(fields.trackId, id),
        ),
    });
    return Boolean(exists);
  },
} as const;
