// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { sql } from "drizzle-orm";

import { db } from "..";
import { albums, playlists, tracks, tracksToPlaylists } from "../schema";

import { isNumber, isString } from "~/utils/validation";

type PlaylistArtwork = string | null | string[];

function decodePlaylistArtwork(value: unknown): PlaylistArtwork {
  if (!isString(value)) return null;
  let parsedArtwork: PlaylistArtwork = value;
  try {
    const res = JSON.parse(value);
    if (Array.isArray(res)) parsedArtwork = res.length === 1 ? res[0] : res;
    else if (isNumber(res)) {
      parsedArtwork = value; //? MD5 hash may just be a number.
    } else parsedArtwork = null;
  } catch {}
  return parsedArtwork;
}

/** Playlist artwork prefers custom artwork, then the first four distinct & defined artwork. */
export function getPlaylistsWithArtwork() {
  return db
    .select({
      id: playlists.name,
      name: playlists.name,
      artwork: sql<PlaylistArtwork>`
        COALESCE(
          ${playlists.artwork},
          NULLIF(
            (
              SELECT json_group_array(track_artwork)
              FROM (
                SELECT COALESCE(t.artwork, a.artwork) AS track_artwork
                FROM ${tracksToPlaylists}
                INNER JOIN ${tracks} t
                  ON ${tracksToPlaylists.trackId} = t.id
                LEFT JOIN ${albums} a
                  ON t.album_id = a.id
                WHERE ${tracksToPlaylists.playlistName} = playlists.name
                  AND COALESCE(t.artwork, a.artwork) IS NOT NULL
                GROUP BY track_artwork
                ORDER BY MIN(${tracksToPlaylists.position})
                LIMIT 4
              )
            ),
            '[]'
          )
        )
      `.mapWith(decodePlaylistArtwork),
    })
    .from(playlists);
}
