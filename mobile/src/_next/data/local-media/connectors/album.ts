// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, inArray, sql } from "drizzle-orm";

import { db } from "~/db";
import {
  albums,
  albumsToArtists,
  artists,
  genres,
  tracks,
  tracksToGenres,
} from "~/db/schema";
import { getArtistsWithArtwork } from "~/db/queries/artist";

import { AlbumArtistsKey } from "~/data/album/utils";

import { iAsc, throwIfNoResults } from "~/_next/shared/utils/drizzle";
import { chunkArray } from "~/_next/shared/utils/object";
import { isNumber } from "~/_next/shared/utils/validation";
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
  /** Update album entry itself. */
  async update(
    id: string,
    values: Partial<{
      name: string;
      artwork: string | null;
      artists: string[];
      isEP: boolean;
      isFavorite: boolean;
      /** Overrides track `year` value. */
      year: number | null;
      /** Overrides track `genre` relations. */
      genres: string[];
    }>,
  ) {
    //? Skip if nothing gets updated.
    if (UpdatableFields.every((field) => values[field] === undefined)) return;
    //? Throw an error if we recieve an empty `artists` array.
    if (values.artists && values.artists.length === 0)
      throw new Error(`\`values.artists\` should not be empty.`);

    return db.transaction((tx) => {
      const {
        artists: albumArtists,
        year,
        genres: trackGenres,
        artwork: altArtwork,
        ...albumValues
      } = values;

      const priorValues = tx
        .select()
        .from(albums)
        .where(eq(albums.id, id))
        .get();
      if (!priorValues) return;
      const albumTrackIds = tx
        .select({ id: tracks.id })
        .from(tracks)
        .where(eq(tracks.albumId, id))
        .all()
        .map((t) => t.id);

      //? 1. First update year & genres on tracks (if specified) before we
      //? potentially merge the album with an existing album.
      if (isNumber(year)) {
        tx.update(tracks).set({ year }).where(eq(tracks.albumId, id)).run();
      }

      if (Array.isArray(trackGenres) && trackGenres.length > 0) {
        tx.insert(genres)
          .values(trackGenres.map((name) => ({ name })))
          .onConflictDoNothing()
          .run();
        tx.delete(tracksToGenres)
          .where(inArray(tracksToGenres.trackId, albumTrackIds))
          .run();
        const newTrackGenreRels = trackGenres.flatMap((genreName) =>
          albumTrackIds.map((trackId) => ({ genreName, trackId })),
        );
        chunkArray(newTrackGenreRels, 400).forEach((chunk) =>
          tx.insert(tracksToGenres).values(chunk).run(),
        );
      }

      //? 2. Identify if we need to update the album.
      const albumContents = {
        ...albumValues,
        altArtwork,
        artistsKey: AlbumArtistsKey.from(albumArtists ?? []) || undefined,
      } satisfies Partial<typeof albums.$inferInsert>;
      (Object.keys(albumContents) as Array<keyof typeof albumContents>).forEach(
        (key) => {
          if (
            albumContents[key] === undefined ||
            albumContents[key] === priorValues[key]
          )
            delete albumContents[key];
        },
      );

      // Exit since we're not updating anything on the album object.
      if (Object.keys(albumContents).length === 0) return;

      //? 3. Update album entry & relations.
      try {
        tx.update(albums).set(albumContents).where(eq(albums.id, id)).run();
        //? If `artistsKey` changes, we need to update the relations.
        if (!albumArtists || albumContents.artistsKey === undefined) return;
        tx.insert(artists)
          .values(albumArtists.map((name) => ({ name })))
          .onConflictDoNothing()
          .run();
        tx.delete(albumsToArtists).where(eq(albumsToArtists.albumId, id)).run();
        tx.insert(albumsToArtists)
          .values(
            albumArtists.map((artistName) => ({ albumId: id, artistName })),
          )
          .run();
      } catch (err) {
        //? If we don't get a constraint error, then propagate the error.
        const constraintErrMsg =
          "UNIQUE constraint failed: albums.name, albums.artists_key";
        if (!(err as Error).message.includes(constraintErrMsg)) throw err;

        //? If we crash, then an album with the changed `name` or `artistsKey`
        //? already exists. In that case, we use that album's id.
        const mergedContent = { ...priorValues, ...albumContents };
        const existingAlbum = tx
          .select({ id: albums.id })
          .from(albums)
          .where(
            and(
              eq(albums.name, mergedContent.name),
              eq(albums.artistsKey, mergedContent.artistsKey!),
            ),
          )
          .get();

        //? If we somehow don't get an existing album, throw the recieved error
        //? since this album should exist.
        if (!existingAlbum) throw err;

        tx.update(tracks)
          .set({ albumId: existingAlbum.id })
          .where(eq(tracks.albumId, id))
          .run();

        //? Return album id the tracks gets merged into.
        return existingAlbum.id;
      }
    });
  },
  //endregion
} as const satisfies Connector.Album & Record<PropertyKey, unknown>;

//#region Internal
const UpdatableFields = [
  "name",
  "artwork",
  "artists",
  "isEP",
  "isFavorite",
  "year",
  "genres",
] as const;
//#endregion
