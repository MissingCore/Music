// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, max } from "drizzle-orm";

import { db } from "~/db";
import { tracksToPlaylists } from "~/db/schema";

export const LocalMediaPlaylistConnector = {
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
} as const;
