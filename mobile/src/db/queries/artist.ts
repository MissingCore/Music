// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { sql } from "drizzle-orm";

import { db } from "..";
import {
  albums,
  albumsToArtists,
  artists,
  tracks,
  tracksToArtists,
} from "../schema";

/**
 * Artist query which has `artwork` fallback to the latest track or random
 * album.
 */
export function getArtistsWithArtwork() {
  return db
    .select({
      id: artists.name,
      name: artists.name,
      artwork: sql<string | null>`
        coalesce(
          ${artists.artwork},
          (
            SELECT COALESCE(t.artwork, a.artwork)
            FROM ${tracksToArtists}
            INNER JOIN ${tracks} t
              ON ${tracksToArtists.trackId} = t.id
            LEFT JOIN ${albums} a
              ON t.album_id = a.id
            WHERE ${tracksToArtists.artistName} = artists.name
              AND COALESCE(t.artwork, a.artwork) IS NOT NULL
            ORDER BY t.year DESC, t.modification_time DESC, t.name ASC
            LIMIT 1
          ),
          (
            SELECT a.artwork
            FROM ${albumsToArtists}
            INNER JOIN ${albums} a
              ON ${albumsToArtists.albumId} = a.id
            WHERE ${albumsToArtists.artistName} = artists.name
              AND a.artwork IS NOT NULL
            LIMIT 1
          )
        )
      `,
    })
    .from(artists);
}
