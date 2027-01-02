// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { MediaCallbackEvent } from "react-native-audio-browser";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

interface DebugStore {
  mediaCallbackEvents: MediaCallbackEvent[];
}

export const debugStore = createStore<DebugStore>()(() => ({
  mediaCallbackEvents: [],
}));

export function useDebugStore<T>(selector: (state: DebugStore) => T): T {
  return useStore(debugStore, selector);
}
