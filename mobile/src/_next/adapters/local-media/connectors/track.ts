// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { asc, eq, getTableColumns, sql } from "drizzle-orm";

import { db } from "~/db";
import { albums, artists, tracks, tracksToArtists } from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";

import { FavoritesPlaylistKey } from "~/_next/constants/media";
import { throwIfNoResults } from "~/_next/utils/drizzle";
import { omitKeys } from "~/_next/utils/object";
import type { Connector } from "../../types";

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
        })
        .from(tracks)
        .leftJoin(albums, eq(tracks.albumId, albums.id))
        .leftJoin(tracksToArtists, eq(tracks.id, tracksToArtists.trackId))
        .where(eq(tracks.id, id))
        .groupBy(tracks.id),
      "err.msg.noTracks",
    );

    const trackArtists = await getArtistsWithArtwork()
      .leftJoin(tracksToArtists, eq(artists.name, tracksToArtists.artistName))
      .where(eq(tracksToArtists.trackId, id))
      .orderBy(asc(artists.name));

    return { ...track, artists: trackArtists };
  },

  /** See if the track is in the "Favorite Tracks" playlist. */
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

  /** Get the list of playlists the track is in. */
  async playlists(id: string) {
    const results = await db.query.tracksToPlaylists.findMany({
      columns: { playlistName: true },
      where: (fields, { eq }) => eq(fields.trackId, id),
    });
    return results.map((p) => p.playlistName);
  },
} as const satisfies Connector.Track & Record<PropertyKey, unknown>;
