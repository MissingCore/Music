// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getR128Gain } from "@missingcore/react-native-metadata-retriever";
import type { Track as AddTrack } from "react-native-audio-browser";

import type { Track } from "~/data/track/types";
import { getArtistsString } from "~/data/artist/utils";
import { playbackStore } from "~/stores/Playback/store";

import { getImageUri, PlaceholderImageFile } from "~/lib/file-system";
import { getSafeUri } from "~/utils/string";
import { isNumber } from "~/utils/validation";

//! Only `applyReplayGainToTrack()` should be exported from this file to
//! minimize the risk of circular dependencies.

/** Returns a formatted Track object that AudioBrowser uses. */
export async function applyReplayGainToTrack(track: Track, apply = true) {
  const { preAmpWTags, preAmpWOTags } = playbackStore.getState();
  let replayGain: number | null = null;
  try {
    if (apply) replayGain = await getR128Gain(track.uri);
  } catch {}
  const finalDB = isNumber(replayGain)
    ? replayGain + preAmpWTags
    : preAmpWOTags;

  return {
    id: track.id,
    src: getSafeUri(track.uri),
    artwork: getImageUri(track.artwork) || PlaceholderImageFile,
    title: track.name,
    artist: getArtistsString(track.artists, "No Artist"),
    album: track.albumName || undefined,
    duration: track.duration,
    replayGain: finalDB,
  } satisfies AddTrack;
}
