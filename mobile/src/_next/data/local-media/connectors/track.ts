// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, getTableColumns, inArray, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  artists,
  hiddenTracks,
  tracks,
  tracksToArtists,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";

import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { chunkArray, pickKeys } from "~/_next/shared/utils/object";
import type { Connector } from "../../types";

export const LocalMediaTrackConnector = {
  async get(id: string) {
    const [track] = await throwIfNoResults(
      db
        .select({
          id: tracks.id,
          name: tracks.name,
          duration: tracks.duration,
          uri: tracks.uri,
          modificationTime: tracks.modificationTime,
          artwork: sql<
            string | null
          >`coalesce(${tracks.artwork}, ${albums.artwork})`,
          album: pickKeys(getTableColumns(albums), ["id", "name", "artwork"]),
          metadata: {
            bitrate: tracks.bitrate,
            sampleRate: tracks.sampleRate,
            format: tracks.format,
            size: tracks.size,
          },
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
      .orderBy(iAsc(artists.name));

    return {
      ...track,
      artists:
        trackArtists.length > 0
          ? trackArtists.map((a) => ({ id: a.name, ...a }))
          : null,
    };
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

  /** "Hide" tracks so they don't show up in the app's library. */
  async hide(
    values: Array<Omit<typeof hiddenTracks.$inferInsert, "hiddenAt">>,
  ) {
    const hiddenAt = Date.now();
    const ids = values.map((t) => t.id);

    return db.transaction((tx) => {
      tx.delete(tracks).where(inArray(tracks.id, ids)).run();
      chunkArray(values, 400).forEach((chunk) =>
        tx
          .insert(hiddenTracks)
          .values(chunk.map((t) => ({ ...t, hiddenAt })))
          .run(),
      );
    });
  },
} as const satisfies Connector.Track & Record<PropertyKey, unknown>;
