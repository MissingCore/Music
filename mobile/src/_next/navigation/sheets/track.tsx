// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { MediaItem } from "~/_next/adapters/types";

import { atom, useAtom } from "~/_next/utils/atom";
import type { SheetRef } from "~/_next/components/sheet";

type TrackSheetData = MediaItem.Track | null;

const dataAtom = atom<TrackSheetData>(null);
export function setTrackSheetData(data: TrackSheetData) {
  dataAtom.set(data);
}

export function TrackSheet({ ref }: { ref: SheetRef }) {
  const data = useAtom(dataAtom);

  return <></>;
}
