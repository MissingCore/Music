// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, like, or, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  albumsToArtists,
  artists,
  playlists,
  tracks,
  tracksToArtists,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";
import { getPlaylistsWithArtwork } from "~/db/queries/playlist";

import { iAsc } from "~/lib/drizzle";
import type { SearchResults, SearchScope } from "./types";

export async function getSearchResults<TScope extends SearchScope>(
  query: string,
  scopes: readonly TScope[],
): Promise<Partial<Pick<SearchResults, TScope>>> {
  const results = {} as SearchResults;

  if (query === "") return results;
  const lowerQuery = query.toLowerCase();

  for (const scope of scopes) {
    if (scope === "album") {
      const result = await db
        .select({
          id: albums.id,
          name: albums.name,
          artwork: albums.artwork,
          artists: sql`json_group_array(
            ${albumsToArtists.artistName} ORDER BY ${iAsc(albumsToArtists.artistName)}
          )`.mapWith((val): string[] => JSON.parse(val)),
        })
        .from(albums)
        .innerJoin(albumsToArtists, eq(albums.id, albumsToArtists.albumId))
        .groupBy(albums.id)
        .where(
          or(
            like(sql`lower(${albums.name})`, `%${lowerQuery}%`),
            like(sql`lower(${albumsToArtists.artistName})`, `${lowerQuery}%`),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN albums.name LIKE ${`${query}%`} THEN 1
              WHEN LOWER(albums.name) LIKE ${`${lowerQuery}%`} THEN 2
              ELSE 3
            END
          `,
          iAsc(albums.name),
        );
      if (result.length > 0) results.album = result;
    } else if (scope === "artist") {
      const result = await getArtistsWithArtwork()
        .where(like(sql`lower(${artists.name})`, `%${lowerQuery}%`))
        .orderBy(
          sql`
            CASE
              WHEN artists.name LIKE ${`${query}%`} THEN 1
              WHEN LOWER(artists.name) LIKE ${`${lowerQuery}%`} THEN 2
              ELSE 3
            END
          `,
          iAsc(artists.name),
        );
      if (result.length > 0) results.artist = result;
    } else if (scope === "playlist") {
      const result = await getPlaylistsWithArtwork()
        .where(like(sql`lower(${playlists.name})`, `%${lowerQuery}%`))
        .orderBy(
          sql`
            CASE
              WHEN playlists.name LIKE ${`${query}%`} THEN 1
              WHEN LOWER(playlists.name) LIKE ${`${lowerQuery}%`} THEN 2
              ELSE 3
            END
          `,
          iAsc(playlists.name),
        );
      if (result.length > 0) results.playlist = result;
    } else if (scope === "track") {
      const result = await db
        .select({
          id: tracks.id,
          name: tracks.name,
          artwork: sql<
            string | null
          >`coalesce(${tracks.artwork}, ${albums.artwork})`,
          album: albums.name,
          artists: sql`NULLIF(
            json_group_array(
              ${tracksToArtists.artistName} ORDER BY ${iAsc(tracksToArtists.artistName)}
            ),
            '[null]'
          )`.mapWith((val): string[] | null =>
            val !== null ? JSON.parse(val) : null,
          ),
        })
        .from(tracks)
        .leftJoin(albums, eq(tracks.albumId, albums.id))
        .leftJoin(tracksToArtists, eq(tracks.id, tracksToArtists.trackId))
        .groupBy(tracks.id)
        .where(
          or(
            like(sql`lower(${tracks.name})`, `%${lowerQuery}%`),
            like(sql`lower(${albums.name})`, `${lowerQuery}%`),
            like(sql`lower(${tracksToArtists.artistName})`, `${lowerQuery}%`),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN tracks.name LIKE ${`${query}%`} THEN 1
              WHEN LOWER(tracks.name) LIKE ${`${lowerQuery}%`} THEN 2
              ELSE 3
            END
          `,
          iAsc(tracks.name),
        );
      if (result.length > 0) results.track = result;
    }
  }

  return results;
}
