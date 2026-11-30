// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ParseKeys } from "i18next";

import type { MutableViewOrder } from "./types";

//#region Layout
export const LayoutOptions = ["list", "grid", "compactGrid"] as const;

export type LayoutOption = (typeof LayoutOptions)[number];
//#endregion

//#region Sort
type SortOption =
  | "name"
  | "artistName"
  | "albumName"
  | "duration"
  | "trackCount"
  | "discoverTime"
  | "addedTime"
  | "modificationTime";

export const SortOptions = {
  album: ["name", "artistName", "duration", "trackCount"],
  artist: ["name", "duration", "trackCount"],
  folder: [
    "name",
    "artistName",
    "albumName",
    "duration",
    "discoverTime",
    "addedTime",
    "modificationTime",
  ],
  genre: ["name", "duration", "trackCount"],
  playlist: ["name", "duration", "trackCount"],
  track: [
    "name",
    "artistName",
    "albumName",
    "duration",
    "discoverTime",
    "addedTime",
    "modificationTime",
  ],
} as const satisfies Record<MutableViewOrder, SortOption[]>;

export type ScreenSortOptions<TScreen extends MutableViewOrder> =
  (typeof SortOptions)[TScreen][number];

export type SortOptionTypeMap = {
  name: string;
  artistName: string | null;
  albumName: string | null;
  duration: number;
  trackCount: number;
  discoverTime: number;
  addedTime: number;
  modificationTime: number;
};

export const SortOptionTranslation = {
  addedTime: "feat.modalViewPreference.extra.added",
  albumName: "term.album",
  artistName: "term.artist",
  discoverTime: "feat.modalViewPreference.extra.discover",
  duration: "feat.modalViewPreference.extra.duration",
  modificationTime: "feat.modalViewPreference.extra.modified",
  name: "feat.trackMetadata.extra.name",
  trackCount: "feat.modalViewPreference.extra.trackCount",
} as const satisfies Record<SortOption, ParseKeys>;
//#endregion

//#region Store
export interface ViewPreferenceStore {
  /** Determines if the store has been hydrated from AsyncStorage. */
  _hasHydrated: boolean;
  /** Get a more accurate initial state. */
  _init: (state: ViewPreferenceStore) => Promise<void>;

  /** Min width of columns in "List" layout. */
  listSize: number;
  /** Min width of columns in "Grid" layout. */
  gridSize: number;
  /** Min width of columns in "Compact Grid" layout. */
  compactGridSize: number;

  albumLayout: LayoutOption;
  albumIsAsc: boolean;
  albumOrder: ScreenSortOptions<"album">;

  artistLayout: LayoutOption;
  artistIsAsc: boolean;
  artistOrder: ScreenSortOptions<"artist">;

  folderIsAsc: boolean;
  folderOrder: ScreenSortOptions<"folder">;

  genreLayout: LayoutOption;
  genreIsAsc: boolean;
  genreOrder: ScreenSortOptions<"genre">;

  playlistLayout: LayoutOption;
  playlistIsAsc: boolean;
  playlistOrder: ScreenSortOptions<"playlist">;

  trackIsAsc: boolean;
  trackOrder: ScreenSortOptions<"track">;
}

export const OmittedFields: string[] = [
  "_hasHydrated",
  "_init",
] satisfies Array<keyof ViewPreferenceStore>;
//#endregion
