// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "~/db";
import type { InvalidTrack } from "~/db/schema";
import { invalidTracks, tracks, tracksToPlaylists } from "~/db/schema";

import {
  getExcludedColumns,
  getSubqueryFields,
  iAsc,
  iDesc,
  throwIfNoResults,
} from "~/lib/drizzle";
import { omitKeys } from "~/utils/object";
import { FavoritesPlaylistKey } from "~/modules/media/constants";
import type { BulkQueriedTrack, SortedTrack, Track } from "./types";
import type { DrizzleFilter, TracksSortOptions } from "../types";
import {
  commonTracksOrIds,
  fromJSONArrayString,
  getTracksOrderedBy,
} from "../utils";
import { commonTrackColumns, structuredTracksView } from "../views";

type InsertedTrack = typeof tracks.$inferInsert;
type InsertedTrackPlaylistRelation = typeof tracksToPlaylists.$inferInsert;

const trackFields = omitKeys(getSubqueryFields(structuredTracksView), [
  "rawArtistName",
  "artistsName",
  "isFavorite",
  "hiddenAt",
]);

//#region GET Methods
export async function getTrack(id: string): Promise<Track> {
  const [result] = await throwIfNoResults(
    db
      .select(trackFields)
      .from(structuredTracksView)
      .where(eq(structuredTracksView.id, id)),
    "err.msg.noTracks",
  );
  return { ...result!, artists: fromJSONArrayString(result!.artists) };
}

//#region Get Relations
export async function getTrackFavoriteStatus(id: string) {
  const isFavorited = await db.query.tracksToPlaylists.findFirst({
    where: (fields, { and, eq }) =>
      and(
        eq(fields.playlistName, FavoritesPlaylistKey),
        eq(fields.trackId, id),
      ),
  });
  return isFavorited ? true : false;
}

export async function getTrackGenres(id: string) {
  const results = await db.query.tracksToGenres.findMany({
    where: (fields, { eq }) => eq(fields.trackId, id),
    columns: { genreName: true },
  });
  return results.map((rel) => rel.genreName);
}

export async function getTrackLyrics(id: string) {
  const result = await db.query.lyrics.findFirst({
    where: (fields, { eq }) => eq(fields.trackId, id),
  });
  return result ?? null;
}

export async function getTrackPlaylists(id: string) {
  const results = await db.query.tracksToPlaylists.findMany({
    where: (fields, { eq }) => eq(fields.trackId, id),
    columns: { playlistName: true },
  });
  return results.map((rel) => rel.playlistName);
}
//#endregion

/** Return the tracks sorted by the View Preferences. */
export async function getSortedTracks<
  TOnlyIds extends boolean | undefined = false,
>(onlyIds?: TOnlyIds, sortOptions?: TracksSortOptions<"track">) {
  const results = await db
    .select(
      onlyIds
        ? { id: structuredTracksView.id }
        : {
            ...commonTrackColumns,
            artistName: structuredTracksView.artistsName,
            addedTime: structuredTracksView.addedTime,
            modificationTime: structuredTracksView.modificationTime,
          },
    )
    .from(structuredTracksView)
    .orderBy(getTracksOrderedBy("track", sortOptions));

  return commonTracksOrIds<SortedTrack, TOnlyIds>(results, onlyIds);
}

export async function getTracks(conditions?: DrizzleFilter) {
  const results = await db
    .select({
      ...commonTrackColumns,
      rawArtistName: structuredTracksView.rawArtistName,
      albumId: structuredTracksView.albumId,
      parentFolder: structuredTracksView.parentFolder,
    })
    .from(structuredTracksView)
    .where(and(...(conditions ?? [])))
    .orderBy(iAsc(structuredTracksView.name));

  return commonTracksOrIds<BulkQueriedTrack, false>(results, false);
}
//#endregion

//#region PATCH Methods
export async function updateTrack(
  id: string,
  values: Partial<Omit<InsertedTrack, "id">>,
) {
  return db.update(tracks).set(values).where(eq(tracks.id, id));
}
//#endregion

//#region PUT Methods
export async function toggleTrackInPlaylist(
  entry: InsertedTrackPlaylistRelation,
  insertAtEnd = true,
) {
  return db.transaction((tx) => {
    const condition = and(
      eq(tracksToPlaylists.playlistName, entry.playlistName),
      eq(tracksToPlaylists.trackId, entry.trackId),
    );

    if (tx.select().from(tracksToPlaylists).where(condition).get()) {
      tx.delete(tracksToPlaylists).where(condition).run();
    } else {
      let newPosition = 0;

      if (insertAtEnd) {
        // Figure out last position in playlist.
        const lastTrack = tx
          .select()
          .from(tracksToPlaylists)
          .where(eq(tracksToPlaylists.playlistName, entry.playlistName))
          .orderBy(iDesc(tracksToPlaylists.position))
          .get();
        newPosition = (lastTrack?.position ?? -1) + 1;
      } else {
        // Increment position of all tracks in playlist.
        tx.update(tracksToPlaylists)
          .set({ position: sql`${tracksToPlaylists.position} + 1` })
          .where(eq(tracksToPlaylists.playlistName, entry.playlistName))
          .run();
      }

      // No conflict check as the track shouldn't exist in the playlist.
      tx.insert(tracksToPlaylists)
        .values({ ...entry, position: newPosition })
        .run();
    }
  });
}

/** Create/update track entries. */
export function upsertTracks(entries: InsertedTrack[]) {
  return db.insert(tracks).values(entries).onConflictDoUpdate({
    target: tracks.id,
    set: UpsertFields,
  });
}
//#endregion

//#region DELETE Methods
type ErrorInfo = { errorName: string; errorMessage: string };

/** Delete track entries, with the option of inserting them into the `InvalidTrack` schema. */
export async function deleteTracks(
  entries: Array<{ id: string; errorInfo?: ErrorInfo }>,
) {
  return db.transaction((tx) => {
    const removedIds: string[] = [];
    const erroredIds = new Set<string>();
    const errorInfoMap: Record<string, ErrorInfo> = {};
    for (const { id, errorInfo } of entries) {
      removedIds.push(id);
      if (errorInfo) {
        erroredIds.add(id);
        errorInfoMap[id] = errorInfo;
      }
    }

    const deletedTracks = tx
      .delete(tracks)
      .where(inArray(tracks.id, removedIds))
      .returning({
        id: tracks.id,
        uri: tracks.uri,
        modificationTime: tracks.modificationTime,
      })
      .all();

    // Exit early if we don't need to add entries to the `InvalidTrack` schema.
    if (erroredIds.size === 0 || deletedTracks.length === 0) return;

    const invalidTracksEntries: InvalidTrack[] = [];
    for (const deletedTrack of deletedTracks) {
      if (!erroredIds.has(deletedTrack.id)) continue;
      const errorInfo = errorInfoMap[deletedTrack.id];
      if (!errorInfo) continue;
      invalidTracksEntries.push({ ...deletedTrack, ...errorInfo });
    }

    if (invalidTracksEntries.length === 0) return;
    // Insert into `InvalidTrack` schema.
    tx.insert(invalidTracks)
      .values(invalidTracksEntries)
      .onConflictDoUpdate({
        target: invalidTracks.id,
        // Replace existing fields with new values.
        set: getExcludedColumns([
          "modificationTime",
          "errorName",
          "errorMessage",
        ]),
      })
      .run();
  });
}
//#endregion

//#region Internal Utils
const UpsertFields = getExcludedColumns([
  "name",
  "rawArtistName", // ! This field is deprecated.
  "albumId",
  "disc",
  "track",
  "year",
  "duration",
  "format",
  "bitrate",
  "sampleRate",
  "uri",
  "addedTime",
  "modificationTime",
  "fetchedArt",
  "size",
]);
//#endregion
