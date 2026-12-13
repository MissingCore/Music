// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  albumsToArtists,
  artists,
  tracks,
  tracksToGenres,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";

import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { Columns, formatYearRange } from "./_utils";
import type { Connector } from "../../types";

export const LocalMediaAlbumConnector = {
  //#region One
  async get(id) {
    //? 1. Get basic stored album details. Throws an error if the album doesn't exist.
    const album = await throwIfNoResults(
      db.query.albums.findFirst({
        columns: { id: true, name: true, artwork: true, isEP: true },
        where: (fields, { eq }) => eq(fields.id, id),
      }),
      `Failed to get data for album with id "${id}".`,
    );

    //? 2. Get aggregated data related to its tracks.
    const [{ minYear, maxYear, ...agg }] = await throwIfNoResults(
      db
        .select({
          ...Columns.ListAggregation,
          //? `minYear` & `maxYear` used to help derive the `year` string.
          minYear: sql<number>`coalesce(min(${tracks.year}), -1)`,
          maxYear: sql<number>`coalesce(max(${tracks.year}), -1)`,
        })
        .from(tracks)
        .where(eq(tracks.albumId, id)),
    );

    //? 3. Get tracks, sorted by disc & track number.
    const albumTracks = await db
      .select({
        ...Columns.DisplayTrack,
        duration: tracks.duration,
        disc: tracks.disc,
        track: tracks.track,
      })
      .from(tracks)
      .where(eq(tracks.albumId, id))
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .orderBy(iAsc(tracks.disc), iAsc(tracks.track));

    //? 4. Get album artists.
    const albumArtists = await getArtistsWithArtwork()
      .leftJoin(albumsToArtists, eq(artists.name, albumsToArtists.artistName))
      .where(eq(albumsToArtists.albumId, id))
      .orderBy(iAsc(artists.name));

    //? 5. Get the genres the tracks in the album identifies as.
    const albumGenres = await db
      .selectDistinct({ name: tracksToGenres.genreName })
      .from(tracks)
      .innerJoin(tracksToGenres, eq(tracks.id, tracksToGenres.trackId))
      .where(eq(tracks.albumId, id))
      .orderBy(iAsc(tracksToGenres.genreName));

    return {
      ...album,
      ...agg,
      year: formatYearRange(minYear, maxYear, null),
      tracks: albumTracks,
      related: {
        artists: albumArtists,
        genres: albumGenres.map(({ name }) => name),
      },
    };
  },

  async getTrackIds(id) {
    const results = await db
      .select({ id: tracks.id })
      .from(tracks)
      .where(eq(tracks.albumId, id))
      .orderBy(iAsc(tracks.disc), iAsc(tracks.track));
    return results.map((t) => t.id);
  },

  /** See if album is favorited. */
  async isFavorite(id: string) {
    const state = await db.query.albums.findFirst({
      where: (fields, { eq }) => eq(fields.id, id),
    });
    return Boolean(state?.isFavorite);
  },
  //#endregion

  //#region Mutations
  /** Update album entry itself (relations should be handled elsewhere). */
  async update(
    id: string,
    values: Partial<Omit<typeof albums.$inferSelect, "id">>,
  ) {
    return db.update(albums).set(values).where(eq(albums.id, id));
  },
  //endregion
} as const satisfies Connector.Album & Record<PropertyKey, unknown>;
