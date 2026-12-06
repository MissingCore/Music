// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getMetadata } from "@missingcore/react-native-metadata-retriever";
import { eq } from "drizzle-orm";
import { createContext, use, useMemo } from "react";

import { db } from "~/db";
import { tracks } from "~/db/schema";

import { LocalMediaAdapter } from "~/_next/data/local-media";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { wait } from "~/_next/shared/utils/promise";
import { TrackSheet, setTrackSheetData } from "./track-sheet";

interface MediaOverlayStore {
  presentTrack: (id: string) => Promise<void>;
}

const MediaOverlayContext = createContext<MediaOverlayStore>({
  presentTrack: async () =>
    console.warn(
      "`presentTrack()` was used outside of a `<MediaOverlayProvider />`.",
    ),
});

interface MediaOverlayProviderProps {
  children: React.ReactNode;
}

export function MediaOverlayProvider(props: MediaOverlayProviderProps) {
  const trackSheetRef = useSheetRef();

  const value: MediaOverlayStore = useMemo(
    () => ({
      presentTrack: async (id) => {
        try {
          const data = await LocalMediaAdapter.track.get(id);
          //? Fetch sample rate if it's not defined, which is possible if
          //? the user uses the MediaStore scanner.
          if (!data.sampleRate) {
            try {
              const res = await getMetadata(data.uri, ["sampleRate"]);
              data.sampleRate = res.sampleRate;
              // Update track in background.
              if (res.sampleRate)
                db.update(tracks)
                  .set({ sampleRate: res.sampleRate })
                  .where(eq(tracks.id, id))
                  .execute();
            } catch {}
          }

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
    <MediaOverlayContext value={value}>
      <TrackSheet ref={trackSheetRef} />
      {props.children}
    </MediaOverlayContext>
  );
}

export function useMediaOverlay() {
  return use(MediaOverlayContext);
}
