// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, count, desc, eq, inArray, notExists, or, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  albumsToArtists,
  artists,
  genres,
  tracks,
  tracksPlayEvents,
  tracksToArtists,
  tracksToGenres,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";

import { iAsc, iDesc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { chunkArray } from "~/_next/shared/utils/object";
import type { Connector, MediaItem } from "../../types";

export const LocalMediaArtistConnector = {
  async get(id) {
    //? 1. Get basic stored artist details. Throws an error if the artist doesn't exist.
    const [artist] = await throwIfNoResults(
      getArtistsWithArtwork().where(eq(artists.name, id)).limit(1),
      "err.msg.noArtists",
    );

    //? 2. Get aggregated data related to its tracks. It's faster to do this rather than
    //? deriving `totalDuration` from reducing `artistTopTracks`.
    const [agg] = await throwIfNoResults(
      db
        .select({
          numTracks: count(tracks.id),
          totalDuration: sql`coalesce(sum(${tracks.duration}), 0)`.mapWith(
            Number,
          ),
        })
        .from(tracksToArtists)
        .where(eq(tracksToArtists.artistName, id))
        .innerJoin(tracks, eq(tracksToArtists.trackId, tracks.id)),
    );

    //? 3. Get tracks, sorted by how many times we played them.
    const artistTopTracks = await db
      .select({
        id: tracks.id,
        name: tracks.name,
        album: albums.name,
        artists: sql`(
          SELECT NULLIF(
            json_group_array(${tracksToArtists.artistName} ORDER BY ${iAsc(tracksToArtists.artistName)}),
            '[]'
          )
          FROM ${tracksToArtists}
          WHERE ${tracksToArtists.trackId} = ${tracks.id}
        )`.mapWith((val): string[] | null =>
          val !== null ? JSON.parse(val) : null,
        ),
        artwork: sql<
          string | null
        >`coalesce(${tracks.artwork}, ${albums.artwork})`,
      })
      .from(tracksToArtists)
      .where(eq(tracksToArtists.artistName, id))
      .innerJoin(tracks, eq(tracksToArtists.trackId, tracks.id))
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .leftJoin(tracksPlayEvents, eq(tracks.id, tracksPlayEvents.trackId))
      .groupBy(tracksToArtists.trackId)
      .orderBy(
        sql`coalesce(ceil(sum(${tracksPlayEvents.playTime}) / ${tracks.duration}), 0) DESC`,
        iAsc(tracks.name),
      );

    //? 4. Get albums, EPs, and albums containing singles.
    const artistAlbums = await db
      .select({
        id: albums.id,
        name: albums.name,
        artwork: albums.artwork,
        isEP: albums.isEP,
        minYear: sql<number>`coalesce(min(${tracks.year}), -1)`,
        maxYear: sql<number>`coalesce(max(${tracks.year}), -1)`,
        numTracks: sql<number>`coalesce(count(${tracks.id}), 0)`,
      })
      .from(albumsToArtists)
      .where(eq(albumsToArtists.artistName, id))
      .innerJoin(albums, eq(albumsToArtists.albumId, albums.id))
      .innerJoin(tracks, eq(albums.id, tracks.albumId))
      .groupBy(albums.id)
      .orderBy(
        sql<number>`coalesce(max(${tracks.year}), -1) DESC`,
        sql<number>`coalesce(min(${tracks.year}), -1) DESC`,
        //? It's not that common for an artist to release multiple albums in the same
        //? year. If they do, we assume they're variants and thus similarily named.
        iDesc(albums.name),
      );

    const { singleAlbums, ...categorizedAlbums } = artistAlbums.reduce<{
      albums: MediaItem.DisplayAlbum[];
      eps: MediaItem.DisplayAlbum[];
      singleAlbums: MediaItem.DisplayAlbum[];
    }>(
      (prev, { isEP, minYear, maxYear, numTracks, ...album }) => {
        const formattedEntry = {
          ...album,
          year: formatYearRange(minYear, maxYear),
        };

        if (isEP) prev.eps.push(formattedEntry);
        else if (numTracks > 1) prev.albums.push(formattedEntry);
        else prev.singleAlbums.push(formattedEntry);

        return prev;
      },
      { albums: [], eps: [], singleAlbums: [] },
    );

    const singleAlbumIds = singleAlbums.map(({ id }) => id);

    //? 5. Get tracks with no albums, tracks in albums with a single track, and tracks in albums not by this artist.
    const artistSingles = await db
      .select({
        id: tracks.id,
        name: tracks.name,
        album: albums.name,
        artists: sql`(
          SELECT NULLIF(
            json_group_array(${tracksToArtists.artistName} ORDER BY ${iAsc(tracksToArtists.artistName)}),
            '[]'
          )
          FROM ${tracksToArtists}
          WHERE ${tracksToArtists.trackId} = ${tracks.id}
        )`.mapWith((val): string[] | null =>
          val !== null ? JSON.parse(val) : null,
        ),
        artwork: sql<
          string | null
        >`coalesce(${tracks.artwork}, ${albums.artwork})`,
      })
      .from(tracksToArtists)
      .innerJoin(tracks, eq(tracksToArtists.trackId, tracks.id))
      .leftJoin(albums, eq(tracks.albumId, albums.id))
      .orderBy(
        desc(tracks.year),
        desc(tracks.modificationTime),
        iAsc(tracks.name),
      )
      .where(
        and(
          eq(tracksToArtists.artistName, id),
          or(
            singleAlbumIds.length > 0
              ? inArray(tracks.albumId, singleAlbumIds)
              : undefined,
            //* Handles tracks with no albums & tracks in albums not by this artist.
            notExists(
              db
                .select()
                .from(albumsToArtists)
                .where(
                  and(
                    eq(albumsToArtists.albumId, tracks.albumId),
                    eq(albumsToArtists.artistName, id),
                  ),
                ),
            ),
          ),
        ),
      );

    //? 6. Get albums that the artist has also appeared on.
    const albumAppearances = await db
      .select({
        id: albums.id,
        name: albums.name,
        artwork: albums.artwork,
        minYear: sql<number>`coalesce(min(${tracks.year}), -1)`,
        maxYear: sql<number>`coalesce(max(${tracks.year}), -1)`,
      })
      .from(tracksToArtists)
      .innerJoin(tracks, eq(tracksToArtists.trackId, tracks.id))
      .innerJoin(albums, eq(tracks.albumId, albums.id))
      .where(
        and(
          eq(tracksToArtists.artistName, id),
          notExists(
            db
              .select()
              .from(albumsToArtists)
              .where(
                and(
                  eq(albumsToArtists.albumId, albums.id),
                  eq(albumsToArtists.artistName, id),
                ),
              ),
          ),
        ),
      )
      .groupBy(albums.id)
      .orderBy(
        sql<number>`coalesce(max(${tracks.year}), -1) DESC`,
        sql<number>`coalesce(min(${tracks.year}), -1) DESC`,
        iDesc(albums.name),
      )
      .then((results) =>
        results.map(({ minYear, maxYear, ...album }) => ({
          ...album,
          year: formatYearRange(minYear, maxYear),
        })),
      );

    //? 7. Get the genres the artist has released music for.
    const artistGenres = await db
      .select({ name: genres.name })
      .from(tracksToArtists)
      .innerJoin(
        tracksToGenres,
        eq(tracksToArtists.trackId, tracksToGenres.trackId),
      )
      .innerJoin(genres, eq(tracksToGenres.genreName, genres.name))
      .where(eq(tracksToArtists.artistName, id))
      .groupBy(genres.name)
      .orderBy(iAsc(genres.name));

    return {
      id,
      name: artist.name,
      artwork: artist.artwork,
      ...agg,
      topTracks: artistTopTracks,
      discography: {
        ...categorizedAlbums,
        singles: artistSingles,
      },
      related: {
        albums: albumAppearances,
        genres: artistGenres.map(({ name }) => name),
      },
    };
  },

  async getTrackIds(id) {
    return db
      .select({ id: tracksToArtists.trackId })
      .from(tracksToArtists)
      .where(eq(tracksToArtists.artistName, id));
  },

  /**
   * Update artists & related relations.
   *
   * **Does not update album relations if `name` is changes due to the complexity.**
   */
  async update(id: string, values: Partial<typeof artists.$inferSelect>) {
    //? Skip if nothing gets updated.
    if (values.name === undefined && values.artwork === undefined) return;
    //? Throw an error if `id = values.name` (since this shouldn't be possible).
    if (id === values.name)
      throw new Error(`\`values.name\` should not equal ${id}.`);

    return db.transaction((tx) => {
      //? Simple artwork update.
      if (values.name === undefined) {
        tx.update(artists).set(values).where(eq(artists.name, id)).run();
        return;
      }

      const priorValues = tx
        .select()
        .from(artists)
        .where(eq(artists.name, id))
        .get();
      if (!priorValues) return;
      const newArtist = { ...priorValues, ...values };

      //? Insert artist entry (to preserve referential integrity).
      tx.insert(artists).values(newArtist).onConflictDoNothing().run();
      if (values.artwork !== undefined)
        tx.update(artists)
          .set({ artwork: values.artwork })
          .where(eq(artists.name, newArtist.name))
          .run();

      //? Update track relations.
      const trackIds = tx
        .select({ trackId: tracksToArtists.trackId })
        .from(tracksToArtists)
        .where(eq(tracksToArtists.artistName, id))
        .all();
      if (trackIds.length > 0) {
        tx.delete(tracksToArtists)
          .where(eq(tracksToArtists.artistName, id))
          .run();
        chunkArray(trackIds, 400).forEach((trackIdChunk) => {
          tx.insert(tracksToArtists)
            .values(
              trackIdChunk.map(({ trackId }) => {
                return { trackId, artistName: newArtist.name };
              }),
            )
            .onConflictDoNothing()
            .run();
        });
      }
    });
  },
} as const satisfies Connector.Artist & Record<PropertyKey, unknown>;

//#region Internal Utils
function formatYearRange(minYear: number, maxYear: number) {
  if (minYear === -1) return "————";
  if (minYear === maxYear) return `${maxYear}`;
  return `${minYear} - ${maxYear}`;
}
//#endregion
