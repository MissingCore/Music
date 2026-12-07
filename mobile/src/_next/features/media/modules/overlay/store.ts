// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { createContext, use } from "react";
import type { StoreApi } from "zustand";
import { useStore } from "zustand";

import type { MediaItem } from "~/_next/data/types";

//? Store context needs to be defined in a separate file to prevent circular
//? dependency as it's used in the provider file & `track-sheet.tsx`.

export interface MediaOverlayStore {
  trackData: MediaItem.Track | null;
  presentTrack: (id: string) => Promise<void>;
}

export const MediaOverlayContext = createContext<StoreApi<MediaOverlayStore>>(
  null as never,
);

export function useMediaOverlayStore<T>(
  selector: (state: MediaOverlayStore) => T,
) {
  const store = use(MediaOverlayContext);
  return useStore(store, selector);
}
