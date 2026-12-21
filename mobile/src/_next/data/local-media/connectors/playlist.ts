// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, max, sql } from "drizzle-orm";

import { db } from "~/db";
import { albums, playlists, tracks, tracksToPlaylists } from "~/db/schema";
import { getPlaylistsWithArtwork } from "~/db/queries/playlist";

import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { sanitizePlaylistName } from "~/_next/features/media/utils";
import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import {
  chunkArray,
  getChangedFields,
  pickKeys,
} from "~/_next/shared/utils/object";
import { Columns } from "./_utils";
import type { Connector } from "../../types";

export const LocalMediaPlaylistConnector = {
  //#region All
  async ids() {
    const results = await db.query.playlists.findMany({
      columns: { name: true },
      where: (fields, { ne }) => ne(fields.name, FavoritesPlaylistKey),
      orderBy: (fields) => iAsc(fields.name),
    });
    return results.map((p) => p.name);
  },
  //#endregion

  //#region One
  async get(id) {
    //? 1. Get basic stored playlist details. Throws an error if the playlist doesn't exist.
    const [playlist] = await throwIfNoResults(
      getPlaylistsWithArtwork().where(eq(playlists.name, id)).limit(1),
      `Failed to get data for playlist "${id}".`,
    );

    //? 2. Get aggregated data related to its tracks.
    const [agg] = await throwIfNoResults(
      db
        .select(Columns.ListAggregation)
        .from(tracksToPlaylists)
        .where(eq(tracksToPlaylists.playlistName, id))
        .innerJoin(tracks, eq(tracksToPlaylists.trackId, tracks.id)),
    );

    //? 3. Get tracks, sorted by position.
    const playlistTracks = await db
      .select(Columns.DisplayTrack)
      .from(tracksToPlaylists)
      .where(eq(tracksToPlaylists.playlistName, id))
      .innerJoin(tracks, eq(tracksToPlaylists.trackId, tracks.id))
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .orderBy(iAsc(tracksToPlaylists.position));

    return {
      ...playlist,
      ...agg,
      tracks: playlistTracks,
    };
  },

  async getTrackIds(id) {
    const results = await db
      .select({ id: tracksToPlaylists.trackId })
      .from(tracksToPlaylists)
      .where(eq(tracksToPlaylists.playlistName, id))
      .orderBy(iAsc(tracksToPlaylists.position));
    return results.map((t) => t.id);
  },

  /** See if playlist is favorited. */
  async isFavorite(id: string) {
    const state = await db.query.playlists.findFirst({
      where: (fields, { eq }) => eq(fields.name, id),
    });
    return Boolean(state?.isFavorite);
  },
  //#endregion

  //#region Mutations
  /** Create a new playlist entry. */
  async create(entry: {
    name: string;
    artwork?: string | null;
    tracks?: string[];
  }) {
    const name = sanitizePlaylistName(entry.name);
    return db.transaction((tx) => {
      tx.insert(playlists).values({ name, artwork: entry.artwork }).run();
      chunkArray(
        (entry.tracks ?? []).map((trackId, position) => {
          return { playlistName: name, trackId, position };
        }),
        400,
      ).forEach((chunk) => tx.insert(tracksToPlaylists).values(chunk).run());
    });
  },

  /** Deletes playlist. */
  async delete(id: string) {
    return db.delete(playlists).where(eq(playlists.name, id));
  },

  /** "Toggles" track in playlist. */
  async toggleTrack(
    entry: { playlistName: string; trackId: string },
    insertAtEnd = false,
  ) {
    return db.transaction((tx) => {
      //? Remove track from playlist if it already existed.
      const wasRemoved = tx
        .delete(tracksToPlaylists)
        .where(
          and(
            eq(tracksToPlaylists.playlistName, entry.playlistName),
            eq(tracksToPlaylists.trackId, entry.trackId),
          ),
        )
        .returning()
        .get();
      if (wasRemoved) return;

      let newPosition = 0;
      if (insertAtEnd) {
        //? Get position of last track in playlist.
        const lastTrack = tx
          .select({ position: max(tracksToPlaylists.position) })
          .from(tracksToPlaylists)
          .where(eq(tracksToPlaylists.playlistName, entry.playlistName))
          .get();
        newPosition = (lastTrack?.position ?? -1) + 1;
      } else {
        //? Increment position of all tracks in playlist.
        tx.update(tracksToPlaylists)
          .set({ position: sql`${tracksToPlaylists.position} + 1` })
          .where(eq(tracksToPlaylists.playlistName, entry.playlistName))
          .run();
      }

      // No conflict check as the track shouldn't exist in the playlist.
      tx.insert(tracksToPlaylists)
        .values({ ...entry, position: newPosition })
        .run();
    });
  },

  /**
   * Update playlist & related relations.
   *
   * ! FIXME: The implementation is very "temporary" as it only supports
   * ! updating the tracks in the playlist.
   */
  async update(
    id: string,
    values: Partial<{
      name: string;
      artwork: string | null;
      isFavorite: boolean;
      /** Ordered list of track ids. */
      tracks: string[];
    }>,
  ) {
    //? Skip if nothing gets updated.
    if (UpdatableFields.every((field) => values[field] === undefined)) return;

    return db.transaction((tx) => {
      const { tracks: playlistTracks, ...playlistValues } = values;

      const priorValues = tx
        .select()
        .from(playlists)
        .where(eq(playlists.name, id))
        .get();
      if (!priorValues) return;

      //? 1. Update track relations if provided.
      if (playlistTracks) {
        tx.delete(tracksToPlaylists)
          .where(eq(tracksToPlaylists.playlistName, id))
          .run();
        chunkArray(
          playlistTracks.map((trackId, position) => {
            return { playlistName: id, trackId, position };
          }),
          400,
        ).forEach((chunk) => tx.insert(tracksToPlaylists).values(chunk).run());
      }

      //? 2. Identify if we need to update the playlist. Exit early if nothing
      //? needs to be updated.
      const playlistContents = getChangedFields(
        priorValues,
        pickKeys(playlistValues, ["name", "artwork", "isFavorite"]),
      );
      if (Object.keys(playlistContents).length === 0) return;

      //? 3. Update playlist entry & relations.
      tx.update(playlists)
        .set(playlistContents)
        .where(eq(playlists.name, id))
        .run();
      if (playlistContents.name) {
        tx.update(tracksToPlaylists)
          .set({ playlistName: playlistContents.name })
          .where(eq(tracksToPlaylists.playlistName, id))
          .run();
      }
    });
  },
  //#endregion
} as const satisfies Connector.Playlist & Record<PropertyKey, unknown>;

//#region Internal
const UpdatableFields = ["name", "artwork", "isFavorite", "tracks"] as const;
//#endregion
