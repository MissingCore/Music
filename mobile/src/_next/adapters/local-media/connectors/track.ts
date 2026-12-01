// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, getTableColumns, sql } from "drizzle-orm";

import { db } from "~/db";
import { albums, tracks, tracksToArtists } from "~/db/schema";

import { FavoritesPlaylistKey } from "~/_next/constants/media";
import { throwIfNoResults } from "~/_next/utils/drizzle";
import { omitKeys } from "~/_next/utils/object";

export const LocalMediaTrackConnector = {
  async get(id: string) {
    const [track] = await throwIfNoResults(
      db
        .select({
          ...omitKeys(getTableColumns(tracks), ["artwork"]),
          artwork: sql<
            string | null
          >`coalesce(${tracks.artwork}, ${albums.artwork})`,
          album: getTableColumns(albums),
          artists: sql`NULLIF(
            json_group_array(${tracksToArtists.artistName} ORDER BY ${tracksToArtists.artistName}),
            '[null]'
          )`.mapWith((value): string[] | null =>
            value !== null ? JSON.parse(value) : null,
          ),
        })
        .from(tracks)
        .leftJoin(albums, eq(tracks.albumId, albums.id))
        .leftJoin(tracksToArtists, eq(tracks.id, tracksToArtists.trackId))
        .where(eq(tracks.id, id))
        .groupBy(tracks.id),
      "err.msg.noTracks",
    );

    return track;
  },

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
