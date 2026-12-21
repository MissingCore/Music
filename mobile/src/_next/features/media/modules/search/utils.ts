// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { SQL } from "drizzle-orm";
import { eq, or, sql } from "drizzle-orm";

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

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function likeLiteral(expression: SQL, pattern: string) {
  return sql`${expression} LIKE ${pattern} ESCAPE ${"\\"}`;
}

export async function getSearchResults<TScope extends SearchScope>(
  query: string,
  scopes: readonly TScope[],
): Promise<Partial<Pick<SearchResults, TScope>>> {
  const results = {} as SearchResults;

  if (query === "") return results;
  const lowerQuery = query.toLowerCase();
  const escapedQuery = escapeLikePattern(query);
  const escapedLowerQuery = escapeLikePattern(lowerQuery);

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
            likeLiteral(sql`lower(${albums.name})`, `%${escapedLowerQuery}%`),
            likeLiteral(
              sql`lower(${albumsToArtists.artistName})`,
              `${escapedLowerQuery}%`,
            ),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${likeLiteral(sql`albums.name`, `${escapedQuery}%`)} THEN 1
              WHEN ${likeLiteral(sql`LOWER(albums.name)`, `${escapedLowerQuery}%`)} THEN 2
              ELSE 3
            END
          `,
          iAsc(albums.name),
        );
      if (result.length > 0) results.album = result;
    } else if (scope === "artist") {
      const result = await getArtistsWithArtwork()
        .where(
          likeLiteral(sql`lower(${artists.name})`, `%${escapedLowerQuery}%`),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${likeLiteral(sql`artists.name`, `${escapedQuery}%`)} THEN 1
              WHEN ${likeLiteral(sql`LOWER(artists.name)`, `${escapedLowerQuery}%`)} THEN 2
              ELSE 3
            END
          `,
          iAsc(artists.name),
        );
      if (result.length > 0) results.artist = result;
    } else if (scope === "playlist") {
      const result = await getPlaylistsWithArtwork()
        .where(
          likeLiteral(sql`lower(${playlists.name})`, `%${escapedLowerQuery}%`),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${likeLiteral(sql`playlists.name`, `${escapedQuery}%`)} THEN 1
              WHEN ${likeLiteral(sql`LOWER(playlists.name)`, `${escapedLowerQuery}%`)} THEN 2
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
            likeLiteral(sql`lower(${tracks.name})`, `%${escapedLowerQuery}%`),
            likeLiteral(sql`lower(${albums.name})`, `${escapedLowerQuery}%`),
            likeLiteral(
              sql`lower(${tracksToArtists.artistName})`,
              `${escapedLowerQuery}%`,
            ),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${likeLiteral(sql`tracks.name`, `${escapedQuery}%`)} THEN 1
              WHEN ${likeLiteral(sql`LOWER(tracks.name)`, `${escapedLowerQuery}%`)} THEN 2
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
