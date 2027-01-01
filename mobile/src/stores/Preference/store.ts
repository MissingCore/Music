// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { I18nManager } from "react-native";
import { Uniwind } from "uniwind";
import { useStore } from "zustand";

import { CHECK_FOR_UPDATES } from "~/env";
import i18next from "~/modules/i18n";
import { LANGUAGES } from "~/modules/i18n/constants";

import { createPersistedStore } from "~/lib/zustand";
import { getCustomFonts } from "~/modules/customization/font/core/data";
import { loadCustomFont } from "~/modules/customization/font/utils";
import { getCustomTheme } from "~/modules/customization/theme/core/data";
import {
  formatCustomTheme,
  resolveCustomTheme,
} from "~/modules/customization/theme/utils";
import type { PreferenceStore } from "./constants";
import { OmittedFields } from "./constants";
import { resolveLanguageConfigs } from "./utils";

export const preferenceStore = createPersistedStore<PreferenceStore>(
  (set) => ({
    _hasHydrated: false,
    _init: async (state) => {
      // Load custom fonts.
      const customFonts = await getCustomFonts();
      await Promise.allSettled(customFonts.map((f) => loadCustomFont(f.uri)));

      // Set app theme on initialization.
      try {
        if (state.activeCustomThemeId) {
          const activeCustomTheme = formatCustomTheme(
            await getCustomTheme(state.activeCustomThemeId),
          );
          resolveCustomTheme(activeCustomTheme);
          set({ activeCustomTheme });
        } else {
          Uniwind.setTheme(state.theme);
        }
      } catch {
        // Reset custom theme if it no longer exists in the database.
        Uniwind.setTheme(state.theme);
        set({ activeCustomThemeId: null, activeCustomTheme: null });
      }

      // Try to use device language if no language is specified.
      await resolveLanguageConfigs(
        state.language ||
          // Get initial locale via React Native API.
          //  - https://github.com/facebook/react-native/issues/33577#issuecomment-1675373285
          I18nManager.getConstants().localeIdentifier?.replace("_", "-") ||
          "en",
        state.forceLTR,
      );
      if (state.language === "") {
        const usedLanguage = i18next.resolvedLanguage;
        // Ensured the resolved value exists.
        const exists = LANGUAGES.some((l) => l.code === usedLanguage);
        set({ language: exists && usedLanguage ? usedLanguage : "en" });
      }
      set({ _hasHydrated: true });
    },

    completedOnboarding: false,
    optimizeInsightsFrom: 0,

    language: "",
    forceLTR: false,

    accentFont: "NType",
    primaryFont: "Geist",
    theme: "system",
    activeCustomThemeId: null,
    activeCustomTheme: null,

    showNavbar: true,
    homeTab: "home",
    tabsOrder: [
      "home",
      "folder",
      "playlist",
      "track",
      "album",
      "artist",
      "genre",
    ],
    tabsVisibility: {
      album: true,
      artist: true,
      folder: true,
      genre: true,
      home: true,
      playlist: true,
      track: true,
    },

    minAlbumLength: 0,

    miniplayerGestures: false,
    dragClearPlayback: false,

    nowPlayingDesign: "vinyl",
    nowPlayingArtworkControls: false,
    nowPlayingGestures: false,
    playbackDelay: 0,
    alternativeInfoLayout: false,
    standardVinylSpeed: false,
    seekbarDesign: "normal",

    squareArtwork: true,

    continuePlaybackOnDismiss: false,
    repeatOnSkip: false,
    reshuffleOnLaunch: false,
    restoreLastPosition: true,
    quickAddQueue: false,
    quickFavorite: false,

    rescanOnLaunch: true,
    optimizedImageSave: true,

    listAllow: [],
    listBlock: [],
    minSeconds: 15,
    separators: [],
    albumArtistFallbackToArtist: true,

    insertAtEndOfPlaylist: true,

    //? Conditionally change default value based on distribution method.
    checkForUpdates: CHECK_FOR_UPDATES,
    rcNotification: false,

    //! Experimental Features
    disableAndroidAuto: true,
    atmosphereEffect: false,
    opaqueColors: false,
    mediaStoreScanner: false,
    queueAwareNext: false,
    largeNowPlayingButtons: false,
  }),
  {
    name: "music::user-preferences",
    skipHydration: true,
    // Only store some fields in AsyncStorage.
    partialize: (state) =>
      Object.fromEntries(
        Object.entries(state).filter(([key]) => !OmittedFields.includes(key)),
      ),
    // Listen to when the store is hydrated.
    onRehydrateStorage: () => {
      return (state, error) => {
        if (error) console.log("[Preference Store]", error);
        else state?._init(state);
      };
    },
  },
);

export function usePreferenceStore<T>(selector: (s: PreferenceStore) => T): T {
  return useStore(preferenceStore, selector);
}
