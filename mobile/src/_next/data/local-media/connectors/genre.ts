// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  genres,
  tracks,
  tracksPlayEvents,
  tracksToGenres,
} from "~/db/schema";
import { getGenresWithArtwork } from "~/db/queries/genre";

import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { Columns, updateCategory } from "./_utils";
import type { Connector } from "../../types";

export const LocalMediaGenreConnector = {
  //#region One
  async get(id) {
    //? 1. Get basic stored genre details. Throws an error if the genre doesn't exist.
    const [genre] = await throwIfNoResults(
      getGenresWithArtwork().where(eq(genres.name, id)).limit(1),
      `Failed to get data for genre "${id}".`,
    );

    //? 2. Get aggregated data related to its tracks. It's faster to do this rather than
    //? deriving `totalDuration` from reducing `genreTopTracks`.
    const [agg] = await throwIfNoResults(
      db
        .select(Columns.ListAggregation)
        .from(tracksToGenres)
        .where(eq(tracksToGenres.genreName, id))
        .innerJoin(tracks, eq(tracksToGenres.trackId, tracks.id)),
    );

    //? 3. Get tracks, sorted by how many times we played them.
    const genreTopTracks = await db
      .select(Columns.DisplayTrack)
      .from(tracksToGenres)
      .where(eq(tracksToGenres.genreName, id))
      .innerJoin(tracks, eq(tracksToGenres.trackId, tracks.id))
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .leftJoin(tracksPlayEvents, eq(tracks.id, tracksPlayEvents.trackId))
      .groupBy(tracksToGenres.trackId)
      .orderBy(
        sql`coalesce(ceil(sum(${tracksPlayEvents.playTime}) / ${tracks.duration}), 0) DESC`,
        iAsc(tracks.name),
      );

    return {
      ...genre,
      ...agg,
      topTracks: genreTopTracks,
    };
  },

  async getTrackIds(id) {
    const results = await db
      .select({ id: tracksToGenres.trackId })
      .from(tracksToGenres)
      .where(eq(tracksToGenres.genreName, id));
    return results.map((t) => t.id);
  },
  //#endregion

  //#region Mutations
  /** Update genres & related relations. */
  async update(id: string, values: Partial<typeof genres.$inferSelect>) {
    return updateCategory(id, values, "genre");
  },
  //#endregion
} as const satisfies Connector.Genre & Record<PropertyKey, unknown>;
