// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { like, sql } from "drizzle-orm";

import { artists, playlists } from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";
import { getPlaylistsWithArtwork } from "~/db/queries/playlist";

import { iAsc } from "~/lib/drizzle";
import type { MediaItem } from "~/_next/data/types";

type SearchScope = "album" | "artist" | "playlist" | "track";

type SearchResults = {
  album: Array<MediaItem.SchemaBase & { artists: string[] | null }>;
  artist: MediaItem.SchemaBase[];
  playlist: Array<
    Omit<MediaItem.SchemaBase, "artwork"> & {
      artwork: string | null | string[];
    }
  >;
  track: Array<MediaItem.SchemaBase & { artists: string[] | null }>;
};

export async function getSearchResults<TScope extends SearchScope>(
  query: string,
  scopes: TScope[],
): Promise<Pick<SearchResults, TScope>> {
  const results = {} as SearchResults;

  if (query === "") return results;
  const lowerQuery = query.toLowerCase();

  for (const scope of scopes) {
    if (scope === "album") {
      console.warn("Album search not implemented...");
    } else if (scope === "artist") {
      results.artist = await getArtistsWithArtwork()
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
    } else if (scope === "playlist") {
      results.playlist = await getPlaylistsWithArtwork()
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
    } else if (scope === "track") {
      console.warn("Track search not implemented...");
    }
  }

  return results;
}
