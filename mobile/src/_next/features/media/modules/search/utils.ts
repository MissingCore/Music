// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, or, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  albumsToArtists,
  artists,
  fileNodes,
  playlists,
  tracks,
  tracksToArtists,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";
import { getPlaylistsWithArtwork } from "~/db/queries/playlist";

import { escapeWildcard, escILike, iAsc } from "~/_next/shared/utils/drizzle";
import { getFileURI } from "~/_next/shared/utils/file";
import type { SearchResults, SearchScope } from "./types";

export async function getSearchResults<TScope extends SearchScope>(
  query: string,
  scopes: readonly TScope[],
): Promise<Partial<Pick<SearchResults, TScope>>> {
  const results = {} as SearchResults;

  if (query === "") return results;
  const escapedQuery = escapeWildcard(query);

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
            escILike(albums.name, `%${escapedQuery}%`),
            escILike(albumsToArtists.artistName, `${escapedQuery}%`),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${escILike(albums.name, `${escapedQuery}%`)} THEN 1
              ELSE 2
            END
          `,
          iAsc(albums.name),
        );
      if (result.length > 0) results.album = result;
    } else if (scope === "artist") {
      const result = await getArtistsWithArtwork()
        .where(escILike(artists.name, `%${escapedQuery}%`))
        .orderBy(
          sql`
            CASE
              WHEN ${escILike(artists.name, `${escapedQuery}%`)} THEN 1
              ELSE 2
            END
          `,
          iAsc(artists.name),
        );
      if (result.length > 0) results.artist = result;
    } else if (scope === "folder") {
      const matchingFolders = await db
        .select()
        .from(fileNodes)
        .where(or(escILike(fileNodes.name, `%${escapedQuery}%`)))
        .orderBy(
          sql`
            CASE
              WHEN ${escILike(fileNodes.name, `${escapedQuery}%`)} THEN 1
              ELSE 2
            END
          `,
          iAsc(fileNodes.name),
        );

      if (matchingFolders.length > 0) {
        const trackFolders = await db
          .selectDistinct({ parentFolder: tracks.parentFolder })
          .from(tracks);
        const trackFolderPaths = new Set(
          trackFolders.map(({ parentFolder }) => parentFolder),
        );
        const result = matchingFolders.filter(({ path }) =>
          trackFolderPaths.has(getFileURI(path)),
        );

        if (result.length > 0) results.folder = result;
      }
    } else if (scope === "playlist") {
      const result = await getPlaylistsWithArtwork()
        .where(escILike(playlists.name, `%${escapedQuery}%`))
        .orderBy(
          sql`
            CASE
              WHEN ${escILike(playlists.name, `${escapedQuery}%`)} THEN 1
              ELSE 2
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
            escILike(tracks.name, `%${escapedQuery}%`),
            escILike(albums.name, `${escapedQuery}%`),
            escILike(tracksToArtists.artistName, `${escapedQuery}%`),
          ),
        )
        .orderBy(
          sql`
            CASE
              WHEN ${escILike(tracks.name, `${escapedQuery}%`)} THEN 1
              ELSE 2
            END
          `,
          iAsc(tracks.name),
        );
      if (result.length > 0) results.track = result;
    }
  }

  return results;
}
