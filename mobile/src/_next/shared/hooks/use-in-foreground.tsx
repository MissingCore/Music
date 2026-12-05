// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect } from "react";
import type { AppStateStatus } from "react-native";
import { AppState } from "react-native";

import { atom, useAtom } from "../utils/atom";

const appStateAtom = atom<AppStateStatus>("unknown");

/** Registers a listener to track `AppStateStatus`. */
export function AppStateListener() {
  useEffect(() => {
    const initAppState = AppState.currentState;
    if (initAppState) appStateAtom.set(initAppState as AppStateStatus);
    const subscription = AppState.addEventListener("change", appStateAtom.set);
    return () => subscription.remove();
  }, []);
  return null;
}

export function useInForeground() {
  const appState = useAtom(appStateAtom);
  return appState === "active";
}
