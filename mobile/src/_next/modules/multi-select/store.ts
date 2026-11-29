// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { atom, useAtom } from "~/_next/utils/atom";

/** Stores the ids of the selected tracks. */
const multiSelectAtom = atom(new Set<string>());

//#region Actions
export function clearSelection() {
  multiSelectAtom.set(new Set());
}

export function toggleTrackSelection(trackId: string) {
  multiSelectAtom.set((data) => {
    const nextData = new Set(data);
    if (data.has(trackId)) nextData.delete(trackId);
    else nextData.add(trackId);
    return nextData;
  });
}
//#endregion

//#region Hooks
export function useIsMultiSelectActive() {
  return useAtom(multiSelectAtom, (data) => data.size > 0);
}

export function useIsTrackSelected(trackId: string) {
  return useAtom(multiSelectAtom, (data) => data.has(trackId));
}
//#endregion
