// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { MediaItem } from "~/_next/data/types";

export type SearchScope = "album" | "artist" | "folder" | "playlist" | "track";

export namespace SearchResult {
  export type Album = MediaItem.SchemaBase & { artists: string[] };

  export type Artist = MediaItem.SchemaBase;

  export type Folder = {
    name: string;
    path: string;
    parentPath: string | null;
    artwork?: never;
  };

  export type Playlist = Omit<MediaItem.SchemaBase, "artwork"> & {
    artwork: string | null | string[];
  };

  export type Track = MediaItem.SchemaBase & {
    album: string | null;
    artists: string[] | null;
  };
}

export type SearchResults = {
  album: SearchResult.Album[];
  artist: SearchResult.Artist[];
  folder: SearchResult.Folder[];
  playlist: SearchResult.Playlist[];
  track: SearchResult.Track[];
};

export type SearchCallback = {
  album: (item: SearchResult.Album) => void | Promise<void>;
  artist: (item: SearchResult.Artist) => void | Promise<void>;
  folder: (item: SearchResult.Folder) => void | Promise<void>;
  playlist: (item: SearchResult.Playlist) => void | Promise<void>;
  track: (item: SearchResult.Track) => void | Promise<void>;
};
