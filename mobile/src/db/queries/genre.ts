// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { sql } from "drizzle-orm";

import { db } from "..";
import { albums, genres, tracks, tracksToGenres } from "../schema";

/** Genre query which has `artwork` fallback to the latest track. */
export function getGenresWithArtwork() {
  return db
    .select({
      id: genres.name,
      name: genres.name,
      artwork: sql<string | null>`
        coalesce(
          ${genres.artwork},
          (
            SELECT COALESCE(t.artwork, a.artwork)
            FROM ${tracksToGenres}
            INNER JOIN ${tracks} t
              ON ${tracksToGenres.trackId} = t.id
            LEFT JOIN ${albums} a
              ON t.album_id = a.id
            WHERE ${tracksToGenres.genreName} = genres.name
              AND COALESCE(t.artwork, a.artwork) IS NOT NULL
            ORDER BY t.year DESC, t.modification_time DESC, t.name ASC
            LIMIT 1
          )
        )
      `,
    })
    .from(genres);
}
