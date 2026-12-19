// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, getTableColumns, inArray } from "drizzle-orm";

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
import type { DrizzleFilter } from "~/_next/shared/utils/drizzle";
import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { chunkArray, pickKeys } from "~/_next/shared/utils/object";
import { Columns } from "./_utils";
import type { Connector } from "../../types";

export const LocalMediaTrackConnector = {
  //#region Many
  async all(conditions: DrizzleFilter = []) {
    return db
      .select(Columns.DisplayTrack)
      .from(tracks)
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .where(and(...conditions));
  },
  //#endregion

  //#region One
  async get(id: string) {
    const [track] = await throwIfNoResults(
      db
        .select({
          id: tracks.id,
          name: tracks.name,
          artwork: Columns.TrackArtwork,
          album: pickKeys(getTableColumns(albums), ["id", "name", "artwork"]),
          metadata: {
            bitrate: tracks.bitrate,
            sampleRate: tracks.sampleRate,
            format: tracks.format,
            size: tracks.size,
          },
          duration: tracks.duration,
          uri: tracks.uri,
          modificationTime: tracks.modificationTime,
        })
        .from(tracks)
        .leftJoin(albums, eq(tracks.albumId, albums.id))
        .where(eq(tracks.id, id)),
      `Failed to get data for track with id "${id}".`,
    );

    const trackArtists = await getArtistsWithArtwork()
      .leftJoin(tracksToArtists, eq(artists.name, tracksToArtists.artistName))
      .where(eq(tracksToArtists.trackId, id))
      .orderBy(iAsc(artists.name));

    return {
      ...track,
      artists: trackArtists.length > 0 ? trackArtists : null,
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
  //#endregion

  //#region Mutations
  /** "Hide" tracks so they don't show up in the app's library. */
  async hide(entries: string[]) {
    const hiddenAt = Date.now();
    const ids = Array.from(new Set(entries));
    if (ids.length === 0) throw new Error("No tracks to hide.");

    return db.transaction((tx) => {
      const entries = tx
        .delete(tracks)
        .where(inArray(tracks.id, ids))
        .returning(
          pickKeys(getTableColumns(tracks), ["id", "name", "uri"] as const),
        )
        .all();
      chunkArray(entries, 400).forEach((chunk) =>
        tx
          .insert(hiddenTracks)
          .values(chunk.map((t) => ({ ...t, hiddenAt })))
          .onConflictDoNothing()
          .run(),
      );
    });
  },

  /** Update the track entry itself (relations should be handled elsewhere). */
  async update(
    id: string,
    values: Partial<Omit<typeof tracks.$inferSelect, "id">>,
  ) {
    return db.update(tracks).set(values).where(eq(tracks.id, id));
  },
  //#endregion
} as const satisfies Connector.Track & Record<PropertyKey, unknown>;
