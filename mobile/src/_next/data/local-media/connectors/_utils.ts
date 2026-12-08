// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { sql } from "drizzle-orm";

import { albums, tracks, tracksToArtists } from "~/db/schema";

import { iAsc } from "~/_next/shared/utils/drizzle";
import type { MediaItem } from "../../types";

//#region SELECT Options
/** `SELECT` options for returning `MediaItem.DisplayAlbum`. */
export const DisplayAlbumColumns = {
  id: albums.id,
  name: albums.name,
  artwork: albums.artwork,
  //? `minYear` & `maxYear` used to help derive the `year` string.
  minYear: sql<number>`coalesce(min(${tracks.year}), -1)`,
  maxYear: sql<number>`coalesce(max(${tracks.year}), -1)`,
};

/** `SELECT` options for returning `MediaItem.DisplayTrack`. */
export const DisplayTrackColumns = {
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
  )`.mapWith((val): string[] | null => (val !== null ? JSON.parse(val) : null)),
};
//#endregion

//#region Formatters
/** Formats object into `MediaItem.DisplayAlbum`. */
export function formatDisplayAlbum<
  TData extends MediaItem.SchemaBase & Record<"minYear" | "maxYear", number>,
>({ id, name, artwork, minYear, maxYear }: TData): MediaItem.DisplayAlbum {
  return { id, name, artwork, year: formatYearRange(minYear, maxYear) };
}
//#endregion

//#region Internal Utils
function formatYearRange(minYear: number, maxYear: number) {
  if (minYear === -1) return "————";
  if (minYear === maxYear) return `${maxYear}`;
  return `${minYear} - ${maxYear}`;
}
//#endregion
