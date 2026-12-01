// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { Asset } from "@missingcore/native-utils/media";
import { getAudioAssets } from "@missingcore/native-utils/media";
import type { SQL } from "drizzle-orm";
import { gt, inArray, sql } from "drizzle-orm";
import { Image } from "expo-image";
import AsyncStorage from "expo-sqlite/kv-store";

import { db } from "~/db";
import type { HiddenTrack } from "~/db/schema";
import {
  albumsToArtists,
  hiddenTracks,
  playlists,
  tracks,
  tracksPlayEvents,
  tracksToArtists,
  tracksToPlaylists,
  waveformSamples,
} from "~/db/schema";

import { updatePlaylist } from "~/data/playlist/api";
import { playbackStore } from "~/stores/Playback/store";
import { preferenceStore } from "~/stores/Preference/store";
import type { ViewPreferenceStore } from "~/stores/ViewPreference/constants";
import { viewPreferenceStore } from "~/stores/ViewPreference/store";

import type { Tab } from "~/stores/Preference/types";
import type { MigrationOption } from "./constants";
import { MigrationHistory } from "./constants";

import { iAsc } from "~/lib/drizzle";
import { chunkArray } from "~/utils/object";
import { BATCH_PRESETS } from "~/utils/promise";
import { isString } from "~/utils/validation";
import { FavoritesPlaylistKey } from "~/modules/media/constants";

/**
 * Run code to change some values prior to indexing for any changes
 * between updates that would require it.
 */
export async function checkForMigrations() {
  const value = await AsyncStorage.getItem("last-adjustment");
  const lastMigrationCode = value !== null ? Number(value) : -1;

  //? Ensure the "Favorite Tracks" playlist exist.
  await db
    .insert(playlists)
    .values({ name: FavoritesPlaylistKey, isFavorite: true })
    .onConflictDoUpdate({
      target: [playlists.name],
      // Keep the "Favorite Tracks" playlist as favorited.
      set: { isFavorite: true },
    });

  // Exit early if we don't need to do any migrations.
  const lastestMigrationCode = Object.keys(MigrationHistory).length - 1;
  if (lastMigrationCode === lastestMigrationCode) return;

  // Get the list of migrations we need to make.
  const pendingMigrations: MigrationOption[] = [];
  for (let i = lastMigrationCode; i < lastestMigrationCode; i++) {
    pendingMigrations.push(...(MigrationHistory[i + 1]?.changes ?? []));
  }

  // Apply migrations.
  for (const migration of pendingMigrations) {
    await MigrationFunctionMap[migration](lastMigrationCode);
  }

  // Make sure we don't do this logic all over again.
  await AsyncStorage.setItem("last-adjustment", `${lastestMigrationCode}`);
}

/** Logic we want to run depending on what migrations we need to do. */
const MigrationFunctionMap: Record<
  MigrationOption,
  (lastMigrationCode: number) => Promise<void>
> = {
  //? v2.6.0
  "hide-home-tab": async () => {
    preferenceStore.setState((prev) => {
      const updatedTabOrder = [...prev.tabsOrder];
      // Don't add "home" if it's already in there.
      if (!prev.tabsOrder.includes("home")) updatedTabOrder.unshift("home");

      const updatedTabsVisibility = Object.fromEntries(
        Object.entries(prev.tabsVisibility).concat([["home", true]]),
      ) as Record<Tab, boolean>;

      return {
        tabsOrder: updatedTabOrder,
        tabsVisibility: updatedTabsVisibility,
      };
    });
  },

  //? v3.0.0-rc.0
  "onboarding-flow": async (lastMigrationCode) => {
    //? Ensure we skip the onboarding screen if `lastMigrationCode !== -1`.
    if (lastMigrationCode !== -1) {
      preferenceStore.setState((prev) => {
        const updatedTabOrder = [...prev.tabsOrder];
        // Don't add "genre" if it's already in there.
        if (!prev.tabsOrder.includes("genre")) updatedTabOrder.push("genre");

        const updatedTabsVisibility = Object.fromEntries(
          Object.entries(prev.tabsVisibility).concat([["genre", true]]),
        ) as Record<Tab, boolean>;

        return {
          completedOnboarding: true,
          //? Enable `checkForUpdates` for existing users as it's off by default
          //? for new users due to now having a proper onboarding screen.
          checkForUpdates: true,

          //? Add "Genre" tab.
          tabsOrder: updatedTabOrder,
          tabsVisibility: updatedTabsVisibility,
        };
      });
    }
  },
  "hidden-tracks": async () => {
    const prevHiddenTracks = await db.query.tracks.findMany({
      columns: { id: true, name: true, uri: true, hiddenAt: true },
      where: (fields, { isNotNull }) => isNotNull(fields.hiddenAt),
    });
    if (prevHiddenTracks.length > 0) {
      const hiddenTrackIds = prevHiddenTracks.map((t) => t.id);
      await db
        .insert(hiddenTracks)
        .values(prevHiddenTracks as HiddenTrack[])
        .onConflictDoNothing();
      // Delete relations from hidden tracks.
      await Promise.allSettled([
        db.delete(tracks).where(inArray(tracks.id, hiddenTrackIds)),
        db
          .delete(tracksToPlaylists)
          .where(inArray(tracksToPlaylists.trackId, hiddenTrackIds)),
        db
          .delete(waveformSamples)
          .where(inArray(waveformSamples.trackId, hiddenTrackIds)),
      ]);
    }
  },
  "multi-artist": async () => {
    //? 1. Create track-artist relations.
    const trackArtistNames = await db.query.tracks.findMany({
      columns: { id: true, rawArtistName: true },
    });

    // `rawArtistName` should already exist in the Artists table, so only
    // the junction table needs to be populated.
    const trackBatches = chunkArray(trackArtistNames, 200);
    for (const tBatch of trackBatches) {
      const entries = tBatch
        .map((relation) => {
          if (!relation || !relation.rawArtistName) return undefined;
          return { trackId: relation.id, artistName: relation.rawArtistName };
        })
        .filter((entry) => entry !== undefined);
      if (entries.length > 0) {
        // Populate junction table with old Artist Name values.
        await db.insert(tracksToArtists).values(entries).onConflictDoNothing();
      }
    }

    //? 2. Create album-artist relations.
    const albumArtistNames = await db.query.albums.findMany({
      columns: { id: true, artistsKey: true },
    });

    // `artistsKey` should already exist in the Artists table, so only
    // the junction table needs to be populated.
    const albumBatches = chunkArray(albumArtistNames, 200);
    for (const aBatch of albumBatches) {
      // Populate junction table with old Artist Name values.
      await db
        .insert(albumsToArtists)
        .values(
          aBatch.map((a) => ({ albumId: a.id, artistName: a.artistsKey })),
        )
        .onConflictDoNothing();
    }
  },
  favorites: async () => {
    //? 1. Fix `playingFrom` if we last played from the "Favorite Tracks" list.
    const { playingFrom } = playbackStore.getState();
    if (playingFrom?.id === "Favorite Tracks") {
      playbackStore.setState({
        playingFrom: { type: "playlist", id: FavoritesPlaylistKey },
      });
    }

    //? 2. Migrate tracks over.
    const favTracks = await db.query.tracks.findMany({
      columns: { id: true },
      where: (fields, { eq }) => eq(fields.isFavorite, true),
      orderBy: (fields) => iAsc(fields.name),
    });

    try {
      if (favTracks.length === 0) return;
      await updatePlaylist(FavoritesPlaylistKey, { tracks: favTracks });
    } catch (err) {
      console.log("[Failed to migrate favorite tracks]", err);
    }
  },

  //? v3.4.0-rc.0
  "clear-image-cache": async () => {
    await Image.clearDiskCache();
  },

  //? v3.5.0-rc.0
  "waveform-slider": async () => {
    const defaultToWaveform: boolean =
      // @ts-expect-error - Field previously existed.
      preferenceStore.getState().waveformSlider;
    if (defaultToWaveform === true) {
      preferenceStore.setState({ seekbarDesign: "waveform" });
    }
  },

  //? v3.6.0-rc.0
  "geist-font": async () => {
    const { accentFont, primaryFont } = preferenceStore.getState();
    const removedFonts = ["Roboto", "Inter"];
    if (isString(accentFont) && removedFonts.includes(accentFont)) {
      preferenceStore.setState({ accentFont: "Geist" });
    }
    if (isString(primaryFont) && removedFonts.includes(primaryFont)) {
      preferenceStore.setState({ primaryFont: "Geist" });
    }
  },
  "insane-play-event-time": async () => {
    //? Delete any `tracksPlayEvents` greater than 30 minutes due to a flaw
    //? with the sleep timer completion not finalizing the session, resulting
    //? in the possibility of a giant entry being added when we play a different
    //? track of close the app.
    await db
      .delete(tracksPlayEvents)
      .where(gt(tracksPlayEvents.playTime, 30 * 60));
  },

  //? v3.10.0-rc.0
  "populate-added-time": async () => {
    //? 1. Populate `addedTime` field on tracks (should be relative fast).
    // Get all audio files discoverable by MediaStore.
    const foundAssets: Asset[] = [];
    let isComplete = false;
    let lastRead: number | undefined;
    try {
      do {
        const { assets, endCursor, hasNextPage } = await getAudioAssets({
          first: BATCH_PRESETS.LIGHT,
          after: lastRead,
        });
        foundAssets.push(...assets);
        // Stop if the page is empty or the cursor did not advance.
        isComplete =
          !hasNextPage || assets.length === 0 || endCursor === lastRead;
        lastRead = endCursor;
      } while (!isComplete);
    } catch (err) {
      //? Seems highly unlikely that querying the content provider without
      //? accepting `READ_MEDIA_AUDIO` permissions (ie: a new user) will
      //? throw an error.
      console.log(err);
    }

    const trackBatches = chunkArray(foundAssets, 100);
    for (const tBatch of trackBatches) {
      if (tBatch.length === 0) continue;

      // Ref: https://orm.drizzle.team/docs/sqlite/guides/update-many-with-different-value
      const sqlChunks: SQL[] = [];
      const ids: string[] = [];

      sqlChunks.push(sql`(case`);
      for (const { id, addedTime } of tBatch) {
        sqlChunks.push(sql`when ${tracks.id} = ${id} then ${addedTime}`);
        ids.push(id);
      }
      sqlChunks.push(sql`end)`);

      await db
        .update(tracks)
        .set({ addedTime: sql.join(sqlChunks, sql.raw(" ")) })
        .where(inArray(tracks.id, ids));
    }

    //? 2. Remove use of `discoverTime` sort option.
    const updatedEntries: Partial<ViewPreferenceStore> = {};
    (["folderOrder", "trackOrder"] as const).forEach((key) => {
      const prevVal = viewPreferenceStore.getState()[key] as string;
      if (prevVal === "discoverTime") updatedEntries[key] = "addedTime";
    });

    if (Object.keys(updatedEntries).length > 0) {
      viewPreferenceStore.setState(updatedEntries);
    }
  },
};
