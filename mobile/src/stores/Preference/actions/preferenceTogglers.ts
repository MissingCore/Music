// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import AsyncStorage from "expo-sqlite/kv-store";
import { I18nManager } from "react-native";
import AudioBrowser from "react-native-audio-browser";

import i18next from "~/modules/i18n";

import { preferenceStore } from "../store";
import { playbackStore } from "../../Playback/store";

import { getAudioBrowserOptions } from "~/lib/react-native-audio-browser";
import { setSharedConfig } from "~/_next/shared/config";

type ToggleableKey =
  | "albumArtistFallbackToArtist"
  | "alternativeInfoLayout"
  | "atmosphereEffect"
  | "checkForUpdates"
  | "dragClearPlayback"
  | "insertAtEndOfPlaylist"
  | "largeNowPlayingButtons"
  | "quickAddQueue"
  | "quickFavorite"
  | "mediaStoreScanner"
  | "miniplayerGestures"
  | "nowPlayingArtworkControls"
  | "nowPlayingGestures"
  | "opaqueColors"
  | "optimizedImageSave"
  | "rcNotification"
  | "rescanOnLaunch"
  | "reshuffleOnLaunch"
  | "repeatOnSkip"
  | "restoreLastPosition"
  | "showNavbar"
  | "squareArtwork"
  | "standardVinylSpeed";

export function toggleKey(key: ToggleableKey) {
  return () => {
    preferenceStore.setState((prev) => ({ [key]: !prev[key] }));
  };
}

export async function toggleAndroidAuto() {
  const prevState = preferenceStore.getState().disableAndroidAuto;
  preferenceStore.setState({ disableAndroidAuto: !prevState });
  // Update a dedicated value in `AsyncStorage` as the value stored in
  // `preferenceStore` may not be hydrated in time by the time we use it.
  await AsyncStorage.setItem("disableAndroidAuto", `${!prevState}`);
}

export async function toggleContinuePlaybackOnDismiss() {
  const nextState = !preferenceStore.getState().continuePlaybackOnDismiss;
  preferenceStore.setState({ continuePlaybackOnDismiss: nextState });
  AudioBrowser.updateOptions(
    getAudioBrowserOptions({ continuePlaybackOnDismiss: nextState }),
  );
}

export function toggleForceLTR() {
  const nextState = !preferenceStore.getState().forceLTR;
  preferenceStore.setState({ forceLTR: nextState });
  I18nManager.allowRTL(nextState ? false : i18next.dir() === "rtl");
  I18nManager.forceRTL(nextState ? false : i18next.dir() === "rtl");
}

export function toggleQueueAwareNext() {
  preferenceStore.setState((prev) => ({
    queueAwareNext: !prev.queueAwareNext,
  }));
  playbackStore.setState({ numQueuedNext: 0 });
}

export function toggleSquareArtwork() {
  const nextState = !preferenceStore.getState().squareArtwork;
  preferenceStore.setState({ squareArtwork: nextState });
  setSharedConfig({ containImage: !nextState });
}
