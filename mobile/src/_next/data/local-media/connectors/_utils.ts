// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { count, eq, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  artists,
  genres,
  tracks,
  tracksToArtists,
  tracksToGenres,
} from "~/db/schema";

import { iAsc } from "~/_next/shared/utils/drizzle";
import { chunkArray } from "~/_next/shared/utils/object";
import type { MediaItem } from "../../types";

//#region SELECT Options
export const Columns = {
  /**
   * Columns representing `MediaItem.DisplayAlbum`.
   *
   * Required Schemas: `albums`, `tracks`
   */
  DisplayAlbum: {
    id: albums.id,
    name: albums.name,
    artwork: albums.artwork,
    //? `minYear` & `maxYear` used to help derive the `year` string.
    minYear: sql<number>`coalesce(min(${tracks.year}), -1)`,
    maxYear: sql<number>`coalesce(max(${tracks.year}), -1)`,
  },

  /**
   * Columns representing `MediaItem.DisplayTrack`.
   *
   * Required Schemas: `albums`, `tracks`
   */
  DisplayTrack: {
    id: tracks.id,
    name: tracks.name,
    artwork: sql<string | null>`coalesce(${tracks.artwork}, ${albums.artwork})`,
    album: albums.name,
    //? Left-joining on `tracksToArtists` will mess up some calculations (ie:
    //? when calculating play-count for tracks).
    artists: sql`(
      SELECT NULLIF(
        json_group_array(${tracksToArtists.artistName} ORDER BY ${iAsc(tracksToArtists.artistName)}),
        '[]'
      )
      FROM ${tracksToArtists}
      WHERE ${tracksToArtists.trackId} = ${tracks.id}
    )`.mapWith((val): string[] | null =>
      val !== null ? JSON.parse(val) : null,
    ),
    uri: tracks.uri,
    duration: tracks.duration,
  },

  /**
   * Columns representing aggregated fields in `MediaItem.MediaListBase`.
   *
   * Required Schemas: `tracks`
   */
  ListAggregation: {
    numTracks: count(tracks.id),
    totalDuration: sql`coalesce(sum(${tracks.duration}), 0)`.mapWith(Number),
  },

  /**
   * Shorthand for deriving track artwork.
   *
   * Required Schemas: `albums`, `tracks`
   */
  TrackArtwork: sql<
    string | null
  >`coalesce(${tracks.artwork}, ${albums.artwork})`,
};
//#endregion

//#region Formatters
/** Formats object into `MediaItem.DisplayAlbum`. */
export function formatDisplayAlbum({
  id,
  name,
  artwork,
  minYear,
  maxYear,
}: MediaItem.SchemaBase &
  Record<"minYear" | "maxYear", number>): MediaItem.DisplayAlbum {
  return { id, name, artwork, year: formatYearRange(minYear, maxYear) };
}

export function formatYearRange<
  TFallback extends string | null | undefined = "————",
>(
  minYear: number,
  maxYear: number,
  fallback?: TFallback,
): TFallback extends null ? string | null : string {
  if (minYear === -1) return fallback === undefined ? "————" : fallback;
  if (minYear === maxYear) return `${maxYear}`;
  return `${minYear} - ${maxYear}`;
}
//#endregion

//#region Reusable Implementations
/**
 * Helper to update artist & genre entries as they share similar code.
 * This supports updating the following:
 *  - Artist/Genre `name` & `artwork
 *  - Artist-Tracks & Genre-Tracks relations
 */
export function updateCategory(
  id: string,
  values: Partial<{ name: string; artwork: string | null }>,
  category: "artist" | "genre",
) {
  //? Skip if nothing gets updated.
  if (values.name === undefined && values.artwork === undefined) return;
  //? Throw an error if `id = values.name` (since this shouldn't be possible).
  if (id === values.name)
    throw new Error(`\`values.name\` should not equal ${id}.`);

  const categorySchema = category === "artist" ? artists : genres;
  const trackRelSchema =
    category === "artist" ? tracksToArtists : tracksToGenres;
  const trackRelKeyField =
    category === "artist"
      ? tracksToArtists.artistName
      : tracksToGenres.genreName;

  return db.transaction((tx) => {
    //? Simple artwork update.
    if (values.name === undefined) {
      tx.update(categorySchema)
        .set(values)
        .where(eq(categorySchema.name, id))
        .run();
      return;
    }

    const priorValues = tx
      .select()
      .from(categorySchema)
      .where(eq(categorySchema.name, id))
      .get();
    if (!priorValues) return;
    const newEntry = { ...priorValues, ...values };

    //? Insert entry (to preserve referential integrity).
    tx.insert(categorySchema).values(newEntry).onConflictDoNothing().run();

    //? Update track relations.
    //?   - We can't do updates as it's possible to have conflicts.
    const trackIds = tx
      .delete(trackRelSchema)
      .where(eq(trackRelKeyField, id))
      .returning({ trackId: trackRelSchema.trackId })
      .all();
    chunkArray(
      trackIds.map(({ trackId }) => {
        return { trackId, [`${category}Name`]: newEntry.name };
      }),
      400,
    ).forEach((chunk) =>
      tx.insert(trackRelSchema).values(chunk).onConflictDoNothing().run(),
    );
  });
}
//#endregion
