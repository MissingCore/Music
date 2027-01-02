// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { Asset } from "@missingcore/native-utils/media";
import { getAudioAssets } from "@missingcore/native-utils/media";
import {
  MetadataPresets,
  getMetadata,
} from "@missingcore/react-native-metadata-retriever";
import { inArray } from "drizzle-orm";

import { db } from "~/db";
import type { InvalidTrack } from "~/db/schema";
import { invalidTracks, tracksToArtists, tracksToGenres } from "~/db/schema";

import { upsertAlbums } from "~/data/album/api";
import { ALBUM_ARTIST_FALLBACK, AlbumArtistsKey } from "~/data/album/utils";
import { createArtists } from "~/data/artist/api";
import { createFolders } from "~/data/folder/api";
import { createGenres } from "~/data/genre/api";
import { deleteTracks, upsertTracks } from "~/data/track/api";
import { preferenceStore } from "~/stores/Preference/store";
import { scanningProgressStore } from "../ScanningProgress";

import { getAPIVersionCode } from "~/lib/device";
import { getExcludedColumns } from "~/lib/drizzle";
import { Stopwatch } from "~/utils/debug";
import { chunkArray } from "~/utils/object";
import { BATCH_PRESETS, isFulfilled, isRejected } from "~/utils/promise";
import { addTrailingSlash, removeFileExtension, splitOn } from "~/utils/string";

/**
 * Difference in `modificiationTime` to trigger a refetch. This is due to
 * Android sometimes changing `modificationTime` with a delta of ~2s even
 * though the file itself hasn't been touched.
 *  - Use the "Deep Rescan" feature if there's an actual update within 5
 *  minutes.
 *
 * Ref:
 *  - https://stackoverflow.com/a/8354791
 *  - https://stackoverflow.com/a/11547476
 */
const CHANGE_DELTA = 5 * 60 * 1000;

/** Index tracks with their metadata into our database. */
export async function findAndSaveAudio() {
  const stopwatch = new Stopwatch();

  //#region Media Discovery
  const {
    listAllow: _listAllow,
    listBlock: _listBlock,
    minSeconds,
  } = preferenceStore.getState();
  const listAllow = _listAllow.map((p) => `file://${addTrailingSlash(p)}`);
  const listBlock = _listBlock.map((p) => `file://${addTrailingSlash(p)}`);

  // Get all audio files discoverable by MediaStore.
  const foundAssets: Asset[] = [];
  let isComplete = false;
  let lastRead: number | undefined;
  do {
    const { assets, endCursor, hasNextPage } = await getAudioAssets({
      first: BATCH_PRESETS.LIGHT,
      after: lastRead,
    });
    foundAssets.push(...assets);
    // Stop if the page is empty or the cursor did not advance.
    isComplete = !hasNextPage || assets.length === 0 || endCursor === lastRead;
    lastRead = endCursor;
  } while (!isComplete);

  const discoveredTracks = foundAssets.filter(
    (a) =>
      // Ensure track is in the allowlist if it's non-empty.
      (listAllow.length === 0 || listAllow.some((p) => a.uri.startsWith(p))) &&
      // Ensure track isn't in the blocklist.
      !listBlock.some((p) => a.uri.startsWith(p)) &&
      // Ensure track meets the minimum duration requirement.
      a.duration > minSeconds,
  );
  console.log(
    `Found ${foundAssets.length} tracks, filtered down to ${discoveredTracks.length} in ${stopwatch.lapTime()}.`,
  );
  //#endregion

  //#region Change Detection
  const savedTracks = await db.query.tracks.findMany({
    columns: {
      id: true,
      modificationTime: true,
      uri: true,
      editedMetadata: true,
    },
  });
  const hiddenTracks = await db.query.hiddenTracks.findMany();
  const erroredTracks = await db.query.invalidTracks.findMany();
  // Format data as objects for faster reads inside a loop.
  const savedMap = Object.fromEntries(savedTracks.map((t) => [t.id, t]));
  const hiddenMap = Object.fromEntries(hiddenTracks.map((t) => [t.id, t]));
  const erroredMap = Object.fromEntries(erroredTracks.map((t) => [t.id, t]));

  // Find the tracks we can skip indexing or need updating.
  const modified = new Set<string>();
  const unmodified = new Set<string>();
  discoveredTracks.forEach(({ id, modificationTime, uri }) => {
    // Skip if track is hidden.
    if (hiddenMap[id]) return unmodified.add(id);

    // Skip if track is new.
    const isSaved = savedMap[id];
    const isInvalid = erroredMap[id];
    if (!isSaved && !isInvalid) return;

    // Get context for determining if track has been modified.
    const isMaybeModified =
      Math.abs(modificationTime - (isSaved ?? isInvalid)!.modificationTime) >
      CHANGE_DELTA;
    const hasEdited = typeof isSaved?.editedMetadata === "number";
    let isDifferentUri = (isSaved ?? isInvalid)!.uri !== uri;

    // A track which has been moved may be detected twice by MediaStore
    // in its new & old location with the same `id`. This logic helps
    // mark the track as modified.
    if (isDifferentUri && unmodified.has(id)) unmodified.delete(id);
    else if (!isDifferentUri && modified.has(id)) isDifferentUri = true; // Encountered old location.

    // Retry indexing if modification time or uri is different.
    if ((!hasEdited && isMaybeModified) || isDifferentUri) modified.add(id);
    else unmodified.add(id);
  });

  const unstagedTracks = discoveredTracks.filter(
    ({ id }) => !unmodified.has(id),
  );

  scanningProgressStore.setState({
    scannedTracks: 0,
    modifiedTracks: discoveredTracks.length - unmodified.size,
    failedTrackScans: 0,
  });
  console.log(`Determined unstaged content in ${stopwatch.lapTime()}.`);
  //#endregion

  //#region Indexing
  // Keep tracks of album ids from reading `artistsKey` & the album name.
  const albumIdMap: Record<string, Record<string, string>> = {};

  const {
    separators: delimiters,
    mediaStoreScanner,
    albumArtistFallbackToArtist,
  } = preferenceStore.getState();

  const useMediaStoreMethod = mediaStoreScanner && getAPIVersionCode() >= 30;
  const assetQuerier = new (
    useMediaStoreMethod ? MediaStoreQuerier : MetadataRetrieverQuerier
  )(delimiters);

  // Query in batches in the situation the user leaves midway, we still have
  // indexed some content.
  const trackBatches = chunkArray(unstagedTracks, assetQuerier.batchAmount);
  for (const tBatch of trackBatches) {
    const { results, errors } = await assetQuerier.query(
      tBatch,
      albumArtistFallbackToArtist,
    );

    scanningProgressStore.setState((prev) => ({
      scannedTracks: prev.scannedTracks + results.length,
      failedTrackScans: prev.failedTrackScans + errors.length,
    }));

    if (errors.length > 0) {
      // Use `deleteTracks` to also delete associated relations.
      await deleteTracks(errors.map(({ id }) => ({ id })));
      await db.insert(invalidTracks).values(errors).onConflictDoUpdate({
        target: invalidTracks.id,
        set: UpsertInvalidTrackFields,
      });
    }
    if (results.length === 0) continue;
    await createFolders(results.map(({ uri }) => uri));

    //#region Album & Artist Creation
    const usedArtists = new Set<string>();
    const usedAlbums: Record<string, Set<string>> = {};
    const trackArtistRels: Array<{ trackId: string; artistName: string }> = [];
    results.forEach(({ id, artistNames, album }) => {
      // Handle track-artist relations.
      artistNames.forEach((artistName) => {
        usedArtists.add(artistName);
        trackArtistRels.push({ trackId: id, artistName });
      });

      // Handle album-artist relations.
      if (album) {
        album.albumArtists.forEach((name) => usedArtists.add(name));
        if (usedAlbums[album.artistsKey]) {
          usedAlbums[album.artistsKey]?.add(album.name);
        } else usedAlbums[album.artistsKey] = new Set([album.name]);
      }
    });

    const artistEntries = [...usedArtists].map((name) => ({ name }));
    if (artistEntries.length > 0) await createArtists(artistEntries);

    const albumEntries = Object.entries(usedAlbums).flatMap(
      ([artistsKey, names]) => [...names].map((name) => ({ name, artistsKey })),
    );
    if (albumEntries.length > 0) {
      // Upserting album will also create the album-artist relations.
      const createdAlbums = await upsertAlbums(albumEntries);
      createdAlbums.map(({ id, name, artistsKey }) => {
        if (albumIdMap[artistsKey]) albumIdMap[artistsKey][name] = id;
        else albumIdMap[artistsKey] = { [name]: id };
      });
    }
    //#endregion

    //#region Genre Creation
    const newGenres = new Set<string>();
    const trackGenreRels = results.flatMap(({ id, genres: trackGenres }) => {
      trackGenres.forEach((genre) => newGenres.add(genre));
      return trackGenres.map((genre) => ({ trackId: id, genreName: genre }));
    });

    const genreEntries = [...newGenres].map((name) => ({ name }));
    if (genreEntries.length > 0) await createGenres(genreEntries);
    //#endregion

    //#region Upsert Tracks
    const trackEntries = results.map(({ artistNames: _, album, ...t }) => {
      let albumId: string | null = null;
      if (album) albumId = albumIdMap[album.artistsKey]?.[album.name] || null;
      return { ...t, albumId };
    });
    const trackIds = trackEntries.map(({ id }) => id);
    await upsertTracks(trackEntries);
    await db.delete(invalidTracks).where(inArray(invalidTracks.id, trackIds));
    // Replace old artist relations.
    await db
      .delete(tracksToArtists)
      .where(inArray(tracksToArtists.trackId, trackIds));
    if (trackArtistRels.length > 0) {
      await db
        .insert(tracksToArtists)
        .values(trackArtistRels)
        .onConflictDoNothing();
    }
    // Replace old genre relations.
    await db
      .delete(tracksToGenres)
      .where(inArray(tracksToGenres.trackId, trackIds));
    if (trackGenreRels.length > 0) {
      await db
        .insert(tracksToGenres)
        .values(trackGenreRels)
        .onConflictDoNothing();
    }
    //#endregion
  }
  //#endregion

  const { scannedTracks, failedTrackScans } = scanningProgressStore.getState();
  console.log(
    `Found/updated ${scannedTracks} tracks & encountered ${failedTrackScans} errors in ${stopwatch.lapTime()}.` +
      `\nCompleted finding & saving audio in ${stopwatch.stop()}`,
  );

  return {
    foundFiles: discoveredTracks,
    unstagedFiles: unstagedTracks,
    changed: discoveredTracks.length - unmodified.size,
  };
}

//#region MediaStore Querier
class MediaStoreQuerier {
  private delimiters: string[] = [];
  // This querier is extremely fast (essentially a SQLite store), so we
  // can increase the batch size.
  batchAmount = BATCH_PRESETS.LIGHT;

  constructor(delimiters: string[]) {
    this.delimiters = delimiters;
  }

  /** Queries metadata for assets from MediaStore. */
  async query(assets: Asset[], albumArtistFallbackToArtist: boolean) {
    const requestedById = new Map(assets.map((a) => [a.id, a]));
    const queryResults = await getAudioAssets({
      first: this.batchAmount,
      fromIds: [...requestedById.keys()],
      returnWithMetadata: true,
    });

    const results: Array<ReturnType<typeof this.formatResult>> = [];
    /** Assets that weren't returned by MediaStore. */
    const errors: InvalidTrack[] = [];

    for (const asset of queryResults.assets) {
      requestedById.delete(asset.id);
      if (asset.metadata === null) errors.push(this.formatError(asset));
      else results.push(this.formatResult(asset, albumArtistFallbackToArtist));
    }

    // Mark results not returned by query as errored.
    for (const asset of requestedById.values()) {
      errors.push({
        ...this.formatError(asset),
        errorName: "MediaStore_Missing_Asset",
        errorMessage: "MediaStore did not return asset.",
      });
    }

    return { results, errors };
  }

  /** Formats `Asset` which has a populated `metadata` field. */
  private formatResult(asset: Asset, albumArtistFallbackToArtist: boolean) {
    const metadata = asset.metadata!;

    const trimmedArtistName = metadata.artist?.trim() || null;
    const trimmedGenre = metadata.genre?.trim() || null;

    let newAlbum;
    const trimmedAlbumTitle = metadata.album?.trim() || null;
    let trimmedAlbumArtist = metadata.albumArtist?.trim() || null;
    if (trimmedAlbumTitle && !trimmedAlbumArtist)
      trimmedAlbumArtist = albumArtistFallbackToArtist
        ? trimmedArtistName
        : ALBUM_ARTIST_FALLBACK;
    if (trimmedAlbumTitle && trimmedAlbumArtist) {
      const albumArtists = splitOn(trimmedAlbumArtist, this.delimiters);
      const artistsKey = AlbumArtistsKey.from(albumArtists);
      if (artistsKey) {
        newAlbum = { name: trimmedAlbumTitle, artistsKey, albumArtists };
      }
    }

    return {
      id: asset.id,
      name: metadata.title?.trim() || removeFileExtension(asset.filename),
      /** @deprecated Do not use this field directly. */
      rawArtistName: trimmedArtistName,
      artistNames: trimmedArtistName
        ? splitOn(trimmedArtistName, this.delimiters)
        : [],
      album: newAlbum,
      track: metadata.trackNumber,
      disc: metadata.discNumber,
      year: metadata.year,
      format: asset.mimeType,
      genres: trimmedGenre ? splitOn(trimmedGenre, this.delimiters) : [],
      bitrate: metadata.bitrate,
      sampleRate: metadata.sampleRate,
      duration: asset.duration,
      uri: asset.uri,
      addedTime: asset.addedTime,
      modificationTime: asset.modificationTime,
      fetchedArt: false,
      size: asset.fileSize,
    };
  }

  /** Formats `Asset` into an entry that can be inserted into the `invalidTracks` table. */
  private formatError(asset: Asset): InvalidTrack {
    return {
      id: asset.id,
      uri: asset.uri,
      modificationTime: asset.modificationTime,
      errorName: "MediaStore_Query_Error",
      errorMessage:
        "MediaStore did not return a `metadata` field with this asset.",
    };
  }
}
//#endregion

//#region MetadataRetriever Querier
class MetadataRetrieverQuerier {
  private delimiters: string[] = [];
  // Batches of 50 is a good number for a slow querier (in the situation the
  // user leaves midway, we would have saved at least some tracks).
  batchAmount = 50;

  constructor(delimiters: string[]) {
    this.delimiters = delimiters;
  }

  /** Queries metadata for assets from our MetadataRetriever package. */
  async query(assets: Asset[], albumArtistFallbackToArtist: boolean) {
    const queryResults = await Promise.allSettled(
      assets.map(async (asset) => {
        const { id, uri, modificationTime } = asset;
        try {
          const trackEntry = await this.getTrackMetadata(
            asset,
            albumArtistFallbackToArtist,
          );
          return Promise.resolve(trackEntry);
        } catch (err) {
          const isError = err instanceof Error;
          const errorInfo = {
            errorName: isError ? err.name : "UnknownError",
            errorMessage: isError
              ? err.message
              : "Rejected for unknown reasons.",
          };
          // We may end up here if the track at the given uri doesn't exist anymore.
          console.log(`[Track ${id}] ${errorInfo.errorMessage}`);
          return Promise.reject({ id, uri, modificationTime, ...errorInfo });
        }
      }),
    );

    return {
      results: queryResults.filter(isFulfilled).map((r) => r.value),
      errors: queryResults
        .filter(isRejected)
        .map((r) => r.reason as InvalidTrack),
    };
  }

  private wantedMetadata = [
    ...MetadataPresets.standard,
    ...["discNumber", "genre", "bitrate", "sampleMimeType", "sampleRate"],
  ] as const;

  /**
   * Get the metadata associated with a track.
   *
   * **Note:** We return `album`, which is non-standard and should be used
   * to create an Album and then swapped out with the created `albumId`.
   */
  private async getTrackMetadata(
    asset: Asset,
    albumArtistFallbackToArtist: boolean,
  ) {
    const { bitrate, sampleRate, ...t } = await getMetadata(
      asset.uri,
      this.wantedMetadata,
    );

    const trimmedArtistName = t.artist?.trim() || null;
    const trimmedGenre = t.genre?.trim() || null;

    let newAlbum;
    const trimmedAlbumTitle = t.albumTitle?.trim() || null;
    let trimmedAlbumArtist = t.albumArtist?.trim() || null;
    if (trimmedAlbumTitle && !trimmedAlbumArtist)
      trimmedAlbumArtist = albumArtistFallbackToArtist
        ? trimmedArtistName
        : ALBUM_ARTIST_FALLBACK;
    if (trimmedAlbumTitle && trimmedAlbumArtist) {
      const albumArtists = splitOn(trimmedAlbumArtist, this.delimiters);
      const artistsKey = AlbumArtistsKey.from(albumArtists);
      if (artistsKey) {
        newAlbum = { name: trimmedAlbumTitle, artistsKey, albumArtists };
      }
    }

    return {
      id: asset.id,
      name: t.title?.trim() || removeFileExtension(asset.filename),
      /** @deprecated Do not use this field directly. */
      rawArtistName: trimmedArtistName,
      artistNames: trimmedArtistName
        ? splitOn(trimmedArtistName, this.delimiters)
        : [],
      album: newAlbum,
      track: t.trackNumber,
      disc: t.discNumber,
      year: t.year,
      format: t.sampleMimeType,
      genres: trimmedGenre ? splitOn(trimmedGenre, this.delimiters) : [],
      bitrate,
      sampleRate,
      duration: asset.duration,
      uri: asset.uri,
      addedTime: asset.addedTime,
      modificationTime: asset.modificationTime,
      fetchedArt: false,
      size: asset.fileSize,
    };
  }
}
//#endregion

//#region Internal Helpers
const UpsertInvalidTrackFields = getExcludedColumns([
  "uri",
  "errorName",
  "errorMessage",
  "modificationTime",
]);
//#endregion
