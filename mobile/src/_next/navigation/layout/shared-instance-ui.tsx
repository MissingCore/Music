// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { createContext, use, useMemo } from "react";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";

import { wait } from "~/_next/utils/promise";
import { useSheetRef } from "~/_next/components/sheet";
import { TrackSheet, setTrackSheetData } from "../sheets/track";

interface SharedInstanceUI {
  presentTrack: (id: string) => Promise<void>;
}

const SharedInstanceUIContext = createContext<SharedInstanceUI>({
  presentTrack: async () =>
    console.warn(
      "`presentTrack()` was used outside of a `<SharedInstanceUIProvider />`.",
    ),
});

interface SharedInstanceUIProviderProps {
  children: React.ReactNode;
}

export function SharedInstanceUIProvider(props: SharedInstanceUIProviderProps) {
  const trackSheetRef = useSheetRef();

  const value: SharedInstanceUI = useMemo(
    () => ({
      presentTrack: async (id) => {
        try {
          const data = await LocalMediaAdapter.track.get(id);
          setTrackSheetData(data);
          await wait(1);
          trackSheetRef.current?.present();
        } catch {
          setTrackSheetData(null);
        }
      },
    }),
    [trackSheetRef],
  );

  return (
    <SharedInstanceUIContext value={value}>
      <TrackSheet ref={trackSheetRef} />
      {props.children}
    </SharedInstanceUIContext>
  );
}

export function useSharedInstanceUI() {
  return use(SharedInstanceUIContext);
}
