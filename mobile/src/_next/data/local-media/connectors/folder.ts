// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { eq } from "drizzle-orm";

import { db } from "~/db";
import { tracks } from "~/db/schema";

import { getFileURI } from "~/_next/shared/utils/file";

export const LocalMediaFolderConnector = {
  //#region One
  /** Return a list of track ids (with no sort preference). */
  async getTrackIds(path: string | null) {
    if (!path) return [];
    let formattedPath = getFileURI(path);
    if (path.at(-1) !== "/") formattedPath += "/";

    const results = await db
      .select({ id: tracks.id })
      .from(tracks)
      .where(eq(tracks.parentFolder, formattedPath));
    return results.map((t) => t.id);
  },
  //#endregion
} as const;
