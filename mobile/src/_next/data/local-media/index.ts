// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { LocalMediaAlbumConnector } from "./connectors/album";
import { LocalMediaArtistConnector } from "./connectors/artist";
import { LocalMediaFolderConnector } from "./connectors/folder";
import { LocalMediaGenreConnector } from "./connectors/genre";
import { LocalMediaPlaylistConnector } from "./connectors/playlist";
import { LocalMediaTrackConnector } from "./connectors/track";
import type { Adapter } from "../types";

export const LocalMediaAdapter = {
  album: LocalMediaAlbumConnector,
  artist: LocalMediaArtistConnector,
  folder: LocalMediaFolderConnector,
  genre: LocalMediaGenreConnector,
  playlist: LocalMediaPlaylistConnector,
  track: LocalMediaTrackConnector,
} as const satisfies Adapter & Record<PropertyKey, unknown>;
