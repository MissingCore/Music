// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, max } from "drizzle-orm";

import { db } from "~/db";
import { playlists, tracksToPlaylists } from "~/db/schema";

import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { sanitizePlaylistName } from "~/_next/features/media/utils";
import { iAsc } from "~/_next/shared/utils/drizzle";
import { chunkArray } from "~/_next/shared/utils/object";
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

  //#region Mutations
  /** Create a new playlist entry. */
  async create(entry: {
    name: string;
    artwork?: string | null;
    tracks?: string[];
  }) {
    const name = sanitizePlaylistName(entry.name);
    return db.transaction((tx) => {
      tx.insert(playlists)
        .values({ name, artwork: entry.artwork })
        .onConflictDoNothing()
        .run();
      // Create playlist-track relations.
      if (entry.tracks && entry.tracks.length > 0) {
        chunkArray(
          entry.tracks.map((tId, position) => {
            return { playlistName: name, trackId: tId, position };
          }),
          400,
        ).forEach((chunk) => tx.insert(tracksToPlaylists).values(chunk).run());
      }
    });
  },

  /** "Toggles" track in playlist. */
  async toggleTrack(entry: { playlistName: string; trackId: string }) {
    return db.transaction((tx) => {
      const condition = and(
        eq(tracksToPlaylists.playlistName, entry.playlistName),
        eq(tracksToPlaylists.trackId, entry.trackId),
      );

      //? Remove track if it already exists.
      if (tx.select().from(tracksToPlaylists).where(condition).get()) {
        tx.delete(tracksToPlaylists).where(condition).run();
        return;
      }

      //? Get position of track in playlist.
      const lastTrack = tx
        .select({ position: max(tracksToPlaylists.position) })
        .from(tracksToPlaylists)
        .where(eq(tracksToPlaylists.playlistName, entry.playlistName))
        .get();
      const position = (lastTrack?.position ?? -1) + 1;
      tx.insert(tracksToPlaylists)
        .values({ ...entry, position })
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
    value: {
      /** Ordered list of track ids. */
      tracks: string[];
    },
  ) {
    return db.transaction((tx) => {
      tx.delete(tracksToPlaylists)
        .where(eq(tracksToPlaylists.playlistName, id))
        .run();
      if (value.tracks.length > 0) {
        const formattedEntries = value.tracks.map((trackId, position) => {
          return { playlistName: id, trackId, position };
        });
        chunkArray(formattedEntries, 400).forEach((chunk) =>
          tx.insert(tracksToPlaylists).values(chunk).run(),
        );
      }
    });
  },
  //#endregion
} as const satisfies Connector.Playlist & Record<PropertyKey, unknown>;
