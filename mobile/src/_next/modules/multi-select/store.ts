// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

interface MultiSelectStore {
  active: boolean;
  /** Stores the ids of the selected tracks. */
  selected: Set<string>;
}

const multiSelectStore = createStore<MultiSelectStore>()(() => ({
  active: false,
  selected: new Set<string>(),
}));

export function useMultiSelectStore<T>(
  selector: (state: MultiSelectStore) => T,
): T {
  return useStore(multiSelectStore, selector);
}

//#region Actions
export const MultiSelect = {
  activate() {
    multiSelectStore.setState({ active: true });
  },
  clear() {
    multiSelectStore.setState({ active: false, selected: new Set() });
  },
  toggleSelction(trackId: string) {
    multiSelectStore.setState((prev) => {
      const updatedSet = new Set(prev.selected);
      if (updatedSet.has(trackId)) updatedSet.delete(trackId);
      else updatedSet.add(trackId);
      return { active: updatedSet.size > 0, selected: updatedSet };
    });
  },
};
//#endregion
