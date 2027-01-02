// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

export const ALBUM_ARTIST_FALLBACK = "Unknown Artist";

export const KEY_SEPARATOR = "[joiner]";

/** Helper functions for generating & using `artistsKey`. */
export const AlbumArtistsKey = {
  /** Generate `artistsKey` from list of artist names. */
  from(artistNames: string[]) {
    const filteredArtistNames = artistNames
      .map((name) => name.trim())
      .filter((name) => !!name);
    if (filteredArtistNames.length === 0) return null;
    // Ensure consistent ordering in `artistsKey` through case-insensitive sorting.
    return filteredArtistNames
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
      .join(KEY_SEPARATOR);
  },

  /** Get the artist names that make up an `artistsKey`. */
  deconstruct(artistsKey: string) {
    return artistsKey.split(KEY_SEPARATOR).filter((name) => !!name);
  },

  /** Make `artistsKey` presentable as a string. */
  toString(artistsKey: string) {
    return this.deconstruct(artistsKey).join(", ");
  },
};

export function shouldDeriveArtistsFromTracks(albumName: string) {
  const lowerAlbumName = albumName.toLowerCase();
  return (
    lowerAlbumName === "unknown artist" || lowerAlbumName === "various artists"
  );
}
