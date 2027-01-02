// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { Font } from "~/modules/customization/font/core/constants";
import type {
  CustomTheme,
  DefaultTheme,
} from "~/modules/customization/theme/core/constants";
import type { Tab } from "./types";

//#region Now Playing Design
export const NowPlayingDesignOptions = [
  "plain",
  "vinyl",
  "vinylOld",
  "none",
  "immersive",
] as const;

export type NowPlayingDesign = (typeof NowPlayingDesignOptions)[number];
//#endregion

//#region Seekbar Design
export const SeekbarDesignOptions = ["normal", "waveform"] as const;

export type SeekbarDesign = (typeof SeekbarDesignOptions)[number];
//#endregion

//#region Store
export interface PreferenceStore {
  /** Determines if the store has been hydrated from AsyncStorage. */
  _hasHydrated: boolean;
  /** Get a more accurate initial state. */
  _init: (state: PreferenceStore) => Promise<void>;

  /** If the user has clicked "Start Scanning Tracks" in the onboarding flow. */
  completedOnboarding: boolean;
  /**
   * Epoch representing first date of month where we should start collapsing
   * the `tracksPlayEvents` database entries.
   */
  optimizeInsightsFrom: number;

  /** Language code of the displayed content. */
  language: string;
  /** If we should use LTR layout with a RTL language. */
  forceLTR: boolean;

  /** Font used for some accent text (ie: major headings). */
  accentFont: Font;
  /** Font used for text. */
  primaryFont: Font;
  /** Acts as current scheme if `activeCustomThemeId` is defined. */
  theme: DefaultTheme;
  /** Id of active custom theme. Has higher priority than `theme`. */
  activeCustomThemeId: string | null;
  /** Values of active custom theme. */
  activeCustomTheme: CustomTheme | null;

  /** If the navbar will be displayed after clicking the hamburger menu. */
  showNavbar: boolean;
  /** Tab that we open up to on app launch. */
  homeTab: Tab;
  /** Order of tabs on the Home screen. */
  tabsOrder: Tab[];
  /** Visibility of the tabs on the Home screen. */
  tabsVisibility: Record<Tab, boolean>;

  /** Minimum number of tracks for album to show in Albums screen. */
  minAlbumLength: number;

  /** If we want swipe controls on the miniplayer. */
  miniplayerGestures: boolean;
  /** If dragging the miniplayer down will reset the playback store. */
  dragClearPlayback: boolean;

  /** Design used for the Now Playing screen. */
  nowPlayingDesign: NowPlayingDesign;
  /** If tapping on the artwork on the Now Playing screen will play/pause the track. */
  nowPlayingArtworkControls: boolean;
  /** If swipe gestures for next/prev is enabled on the Now Playing screen. */
  nowPlayingGestures: boolean;
  /** Delay before next track is naturally played. */
  playbackDelay: number;
  /** If we use a different layout for the "info" row on the Now Playing screen. */
  alternativeInfoLayout: boolean;
  /** If the vinyl should spin at 33 1/3 rpm (1.8s per revolution) instead of 2.5 rpm (24s per revolution). */
  standardVinylSpeed: boolean;
  /** Type of seekbar rendered on Now Playing screen. */
  seekbarDesign: SeekbarDesign;

  /** If we use `contentFit="cover"` for artwork. */
  squareArtwork: boolean;

  /** If playback will continue when we dismiss the app. */
  continuePlaybackOnDismiss: boolean;
  /** Whether we stay on "Repeat One" mode when we skip. */
  repeatOnSkip: boolean;
  /** Whether the queue gets reshuffled on app launch. */
  reshuffleOnLaunch: boolean;
  /** Whether we'll restore the track to the last played position. */
  restoreLastPosition: boolean;
  /** Shows button to add track to queue on `<Track />` item. */
  quickAddQueue: boolean;
  /** Shows button to add track to "Favorite Tracks" playlist on `<Track />` item. */
  quickFavorite: boolean;

  /** If we should rescan the library on app launch. */
  rescanOnLaunch: boolean;
  /** If tracks use the artwork from their album. */
  optimizedImageSave: boolean;

  /** Directories we'll limit to when looking for tracks. */
  listAllow: string[];
  /** Directories we'll ignore when looking for tracks. */
  listBlock: string[];
  /** Minimum number of seconds a track needs to have to be saved. */
  minSeconds: number;
  /** Strings used to determine multi-value items. */
  separators: string[];
  /** If `albumArtist` fallback to `artist`. Otherwise, we use `Unknown Artist`. */
  albumArtistFallbackToArtist: boolean;

  /** If tracks are inserted at the end of the playlist. */
  insertAtEndOfPlaylist: boolean;

  /** If we should check for updates on app launch. */
  checkForUpdates: boolean;
  /** If the user should be notified about `-rc` versions. */
  rcNotification: boolean;

  //! Experimental Features
  /** Prevent calling `AudioBrowser.configureBrowser` on startup. */
  disableAndroidAuto: boolean;
  /** Replaces the background with a blurred image. */
  atmosphereEffect: boolean;
  /** Adds an opacity slider in our color picker input. */
  opaqueColors: boolean;
  /** Whether MediaStore is used to extract metadata. Requires Android 11+. */
  mediaStoreScanner: boolean;
  /**
   * Tracks added via "Play Next" will attempt to added after the previous
   * added track. Tracking resets after app session ends.
   */
  queueAwareNext: boolean;
  /**
   *  Render larger player buttons on the "Now Playing" screen.
   *
   * @deprecated - This is temporary since the "Now Playing" design may change in v4.
   */
  largeNowPlayingButtons: boolean;
}

export const OmittedFields: string[] = [
  "_hasHydrated",
  "_init",
  "activeCustomTheme",
] satisfies Array<keyof PreferenceStore>;
//#endregion
