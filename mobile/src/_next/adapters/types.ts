// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { albums, artists, tracks } from "~/db/schema";

export namespace MediaItem {
  interface Base {
    id: string;
    name: string;
    artwork: string | null;
  }

  export interface DisplayAlbum extends Base {
    year: string;
  }

  export interface DisplayTrack extends Base {
    artists: string[] | null;
  }

  export interface DisplayTrack2 extends Base {
    album: string | null;
  }

  export type Track = typeof tracks.$inferSelect & {
    album: typeof albums.$inferSelect | null;
    artists: Array<typeof artists.$inferSelect> | null;
  };
}

export namespace Connector {
  export interface Artist {
    /** Get information about this artist (including discography). */
    get(id: string): Promise<{
      name: string;
      artwork: string | null;
      numTracks: number;
      totalDuration: number;

      topTracks: MediaItem.DisplayTrack2[];

      discography: {
        albums: MediaItem.DisplayAlbum[];
        eps: MediaItem.DisplayAlbum[];
        /** Includes tracks by this artist that appear in albums not by this artist. */
        singles: MediaItem.DisplayTrack2[];
      };

      related: {
        albums: MediaItem.DisplayAlbum[];
        genres: string[];
      };
    }>;

    /** Return a list of track ids (with no sort preference). */
    getTrackIds(id: string): Promise<Array<{ id: string }>>;
  }

  export interface Genre {
    /** Get information about this genre. */
    get(id: string): Promise<{
      name: string;
      artwork: string | null;
      numTracks: number;
      totalDuration: number;

      topTracks: MediaItem.DisplayTrack[];
    }>;

    /** Return a list of track ids (with no sort preference). */
    getTrackIds(id: string): Promise<Array<{ id: string }>>;
  }

  export interface Playlist {
    /** Get the ids of playlists already saved. */
    ids(): Promise<string[]>;
  }

  export interface Track {
    /** Get information about this track. */
    get(id: string): Promise<MediaItem.Track>;
  }
}

export interface Adapter<
  TArtistConnector extends Connector.Artist = Connector.Artist,
  TGenreConnector extends Connector.Genre = Connector.Genre,
  TPlaylistConnector extends Connector.Playlist = Connector.Playlist,
  TTrackConnector extends Connector.Track = Connector.Track,
> {
  artist: TArtistConnector;
  genre: TGenreConnector;
  playlist: TPlaylistConnector;
  track: TTrackConnector;
}
