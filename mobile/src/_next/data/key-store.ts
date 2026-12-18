// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

export const q = {
  album: {
    all: ["album"] as const,
    detail: (id: string) => [...q.album.all, "detail", id] as const,
    isFavorite: (id: string) => [...q.album.detail(id), "isFavorite"] as const,
  },
  artist: {
    all: ["artist"] as const,
    detail: (id: string) => [...q.artist.all, "detail", id] as const,
  },
  genre: {
    all: ["genre"] as const,
    detail: (id: string) => [...q.genre.all, "detail", id] as const,
  },
  playlist: {
    all: ["playlist"] as const,
    ids: () => [...q.playlist.all, "ids"] as const,
    detail: (id: string) => [...q.playlist.all, "detail", id] as const,
    isFavorite: (id: string) =>
      [...q.playlist.detail(id), "isFavorite"] as const,
  },
  track: {
    all: ["track"] as const,
    detail: (id: string) => [...q.track.all, "detail", id] as const,
    isFavorite: (id: string) => [...q.track.detail(id), "isFavorite"] as const,
    playlists: (id: string) => [...q.track.detail(id), "playlists"] as const,
  },
};
