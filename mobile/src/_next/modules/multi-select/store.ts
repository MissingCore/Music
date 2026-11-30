// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

interface TrackMultiSelectStore {
  enabled: boolean;
  /** Stores the ids of the selected tracks. */
  selected: Set<string>;
}

const trackMultiSelectStore = createStore<TrackMultiSelectStore>()(() => ({
  enabled: false,
  selected: new Set<string>(),
}));

export function useTrackMultiSelectStore<T>(
  selector: (state: TrackMultiSelectStore) => T,
): T {
  return useStore(trackMultiSelectStore, selector);
}

//#region Actions
export const TrackMultiSelect = {
  enable() {
    trackMultiSelectStore.setState({ enabled: true });
  },
  clear() {
    trackMultiSelectStore.setState({ enabled: false, selected: new Set() });
  },
  toggleSelction(trackId: string) {
    trackMultiSelectStore.setState((prev) => {
      const updatedSet = new Set(prev.selected);
      if (updatedSet.has(trackId)) updatedSet.delete(trackId);
      else updatedSet.add(trackId);
      return { enabled: updatedSet.size > 0, selected: updatedSet };
    });
  },
};
//#endregion
