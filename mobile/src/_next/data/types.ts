// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

export namespace MediaItem {
  /** Minimum shared fields for all returned data. */
  export interface SchemaBase {
    /**
     * Not all schemas have a dedicated `id` field, so alias it to the "id"
     * used by the schema.
     */
    id: string;
    name: string;
    artwork: string | null;
  }

  /** Representation of data used to display a list. */
  export interface MediaListBase extends SchemaBase {
    numTracks: number;
    totalDuration: number;
  }

  //#region List Data Representation
  //? Representation of data when rendered in a list (ie: details are "sparse").

  export interface DisplayAlbum extends SchemaBase {
    /** String indicating the release year/range. */
    year: string;
  }

  export interface DisplayTrack extends SchemaBase {
    /** Name of album. */
    album: string | null;
    /** List of artist names (sorted). */
    artists: string[] | null;
    uri: string;

    duration: number;
    disc?: number | null;
    track?: number | null;
  }
  //#endregion

  //#region Primary Representation
  //? More broadly used representation of data.

  export interface Track extends SchemaBase {
    album: SchemaBase | null;
    artists: SchemaBase[] | null;

    duration: number;
    uri: string;
    modificationTime: number;

    metadata?: {
      bitrate: number | null;
      sampleRate: number | null;
      format: string | null;
      size: number | null;
    };
  }
  //#endregion
}

export namespace Connector {
  export interface Album {
    /** Get information about this album. */
    get(id: string): Promise<
      MediaItem.MediaListBase & {
        isEP: boolean;
        year: string | null;
        tracks: MediaItem.DisplayTrack[];
        /**
         * "Special artist placeholder name" used by album (ie: `Unknown Artist`,
         * `Various Artists`).
         */
        specialPurposeArtistName?: string;

        related: {
          artists: MediaItem.SchemaBase[];
          genres: string[];
        };
      }
    >;

    /** Return a list of track ids (sorted by disc + track numbers). */
    getTrackIds(id: string): Promise<string[]>;
  }

  export interface Artist {
    /** Get information about this artist (including discography). */
    get(id: string): Promise<
      MediaItem.MediaListBase & {
        topTracks: MediaItem.DisplayTrack[];

        discography: {
          albums: MediaItem.DisplayAlbum[];
          eps: MediaItem.DisplayAlbum[];
          /** Includes tracks by this artist that appear in albums not by this artist. */
          singles: MediaItem.DisplayTrack[];
        };

        related: {
          albums: MediaItem.DisplayAlbum[];
          genres: string[];
        };
      }
    >;

    /** Return a list of track ids (with no sort preference). */
    getTrackIds(id: string): Promise<string[]>;
  }

  export interface Genre {
    /** Get information about this genre. */
    get(id: string): Promise<
      MediaItem.MediaListBase & {
        topTracks: MediaItem.DisplayTrack[];
      }
    >;

    /** Return a list of track ids (with no sort preference). */
    getTrackIds(id: string): Promise<string[]>;
  }

  export interface Playlist {
    /** Get the ids of playlists already saved. */
    ids(): Promise<string[]>;

    /** Get information about this playlist. */
    get(id: string): Promise<
      Omit<MediaItem.MediaListBase, "artwork"> & {
        artwork: string | null | string[];
        tracks: MediaItem.DisplayTrack[];
      }
    >;

    /** Return a list of track ids (sorted by position). */
    getTrackIds(id: string): Promise<string[]>;
  }

  export interface Track {
    /** Get all tracks. */
    all(): Promise<MediaItem.DisplayTrack[]>;

    /** Get information about this track. */
    get(id: string): Promise<MediaItem.Track>;
  }
}

export interface Adapter<
  TAlbumConnector extends Connector.Album = Connector.Album,
  TArtistConnector extends Connector.Artist = Connector.Artist,
  TGenreConnector extends Connector.Genre = Connector.Genre,
  TPlaylistConnector extends Connector.Playlist = Connector.Playlist,
  TTrackConnector extends Connector.Track = Connector.Track,
> {
  album: TAlbumConnector;
  artist: TArtistConnector;
  genre: TGenreConnector;
  playlist: TPlaylistConnector;
  track: TTrackConnector;
}
