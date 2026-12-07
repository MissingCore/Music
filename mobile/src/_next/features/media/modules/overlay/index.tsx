// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getMetadata } from "@missingcore/react-native-metadata-retriever";
import { eq } from "drizzle-orm";
import { useRef } from "react";
import type { StoreApi } from "zustand";
import { createStore } from "zustand";

import { db } from "~/db";
import { tracks } from "~/db/schema";

import { LocalMediaAdapter } from "~/_next/data/local-media";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { wait } from "~/_next/shared/utils/promise";
import type { MediaOverlayStore } from "./store";
import { MediaOverlayContext } from "./store";
import { TrackSheet } from "./track-sheet";

interface MediaOverlayProviderProps {
  children: React.ReactNode;
}

export function MediaOverlayProvider(props: MediaOverlayProviderProps) {
  const trackSheetRef = useSheetRef();

  const storeRef = useRef<StoreApi<MediaOverlayStore>>(null);
  if (!storeRef.current) {
    storeRef.current = createStore<MediaOverlayStore>()((set) => ({
      trackData: null,
      presentTrack: async (id) => {
        try {
          const data = await LocalMediaAdapter.track.get(id);
          //? Fetch sample rate if it's not defined, which is possible if
          //? the user uses the MediaStore scanner.
          if (data.metadata.sampleRate === null) {
            try {
              const res = await getMetadata(data.uri, ["sampleRate"]);
              data.metadata.sampleRate = res.sampleRate;
              // Update track in background.
              if (res.sampleRate)
                db.update(tracks)
                  .set({ sampleRate: res.sampleRate })
                  .where(eq(tracks.id, id))
                  .execute();
            } catch {}
          }

          set({ trackData: data });
          await wait(1);
          trackSheetRef.current?.present();
        } catch {
          set({ trackData: null });
        }
      },
    }));
  }

  return (
    <MediaOverlayContext value={storeRef.current}>
      <TrackSheet ref={trackSheetRef} />
      {props.children}
    </MediaOverlayContext>
  );
}
