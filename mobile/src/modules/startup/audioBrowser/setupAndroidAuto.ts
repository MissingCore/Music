// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type {
  BrowserConfiguration,
  BrowserSource,
  ResolvedTrack,
  Section,
} from "react-native-audio-browser";

import { db } from "~/db";

import i18next from "~/modules/i18n";
import { getAlbum, getAlbumsSummary } from "~/data/album/api";
import { getArtistsString } from "~/data/artist/utils";
import { getPlaylist, getPlaylistsSummary } from "~/data/playlist/api";
import { getSortedTracks } from "~/data/track/api";
import type { CommonTrack } from "~/data/types";
import { PlaybackControls } from "~/stores/Playback/actions";

import { getImageUri, PlaceholderImageFile } from "~/lib/file-system";
import { capitalize, getSafeUri } from "~/utils/string";
import { ReservedPlaylists } from "~/modules/media/constants";
import type { MediaImage } from "~/modules/media/components/MediaImage";
import type { MediaType, PlayFromSource } from "~/stores/Playback/types";

/** Structure to represent Android Auto. */
export const browserConfiguration: BrowserConfiguration = {
  tabs: [
    { title: "Albums", path: "/album", style: { display: "grid" } },
    { title: "Playlists", path: "/playlist", style: { display: "grid" } },
    { title: "Tracks", path: "/track" },
  ],

  routes: {
    "/album": () => getMediaCategoryRoute("album", getAlbumsSummary),
    "/album/{id}": getMediaCategoryEntryRoute("album", getAlbum),
    "/playlist": () => getMediaCategoryRoute("playlist", getPlaylistsSummary),
    "/playlist/{id}": getMediaCategoryEntryRoute("playlist", getPlaylist),
    "/track": getMediaCategoryEntryRoute("track", async () => {
      return { name: "Tracks", tracks: await getSortedTracks() };
    }),
  },

  //* Only load a single track to be consistent with our playback strategy.
  singleTrack: true,

  //* Triggered when we select a track in Android Auto.
  handleTrackLoad: async ({ track }) => {
    const trackUri = track.src ? decodeURIComponent(track.src) : undefined;
    const androidAutoURL = track.path; // ie: `/album/srzxiew5ihjsxe6u706siqfq?__trackId=......`

    //? Fallback to playing the track in the Playback store if we don't
    //? have context on the selected track & list.
    if (!trackUri || !androidAutoURL) return PlaybackControls.play();

    //? Derive the `PlayFromSource` from the url.
    const [_, lType, lId] = androidAutoURL.split("?__trackId")[0]!.split("/");
    let listSource = {
      type: lType,
      id: decodeURIComponent(lId ?? ""),
    } as PlayFromSource;
    //* We need to pay attention to the special case of playing from the "Tracks" list.
    if (lType === "track") {
      listSource = { type: "playlist", id: ReservedPlaylists.tracks };
    } else if (!listSource.type || !listSource.id) {
      return PlaybackControls.play();
    }

    //? Get the id of the selected track since we can't pass it down.
    const activeTrack = await db.query.tracks.findFirst({
      where: (fields, { eq }) => eq(fields.uri, trackUri),
    });

    //? Simplest way of updating the Playback store when we change
    //? lists via Android Auto.
    return PlaybackControls.playFromList({
      source: listSource,
      trackId: activeTrack?.id,
    });
  },
};

//#region Internal Helpers
/** Generate route containing all lists of a given category. */
async function getMediaCategoryRoute(
  category: MediaType,
  loader: () => Promise<
    Array<{
      name: string;
      id?: string;
      artistName?: string;
      trackCount: number;
      artwork: MediaImage.ImageSource;
    }>
  >,
): Promise<ResolvedTrack> {
  const data = await loader();
  return {
    path: `/${category}`,
    title: `${capitalize(category)}s`,
    children: data
      .filter(({ trackCount }) => trackCount > 0)
      .map(({ artwork, ...item }) => {
        return {
          path: `/${category}/${encodeURIComponent(item.id ?? item.name)}`,
          title: item.name,
          subtitle:
            item.artistName ||
            i18next.t("plural.track", { count: item.trackCount }),
          artwork:
            getImageUri(Array.isArray(artwork) ? artwork[0] : artwork) ||
            PlaceholderImageFile,
        };
      }),
  };
}

type PreFormattedBrowserTrack = CommonTrack & { disc?: number | null };

/** Generate route for list in a given category. */
function getMediaCategoryEntryRoute(
  category: MediaType,
  loader: (
    id: string,
  ) => Promise<{ name: string; tracks: PreFormattedBrowserTrack[] }>,
): BrowserSource {
  return async ({ routeParams }): Promise<ResolvedTrack> => {
    const id = routeParams!.id!; // Undefined for `/track`, but we return a fixed route.
    const data = await loader(decodeURIComponent(id));
    // Only available for tracks in "Album" entry.
    const hasDiscLabel = (data.tracks.at(-1)?.disc ?? -1) > 1;

    const formatTrack = (track: PreFormattedBrowserTrack) => {
      const artistsStr = getArtistsString(track.artists);
      return {
        src: getSafeUri(track.uri),
        title: track.name,
        subtitle: artistsStr,
        artist: artistsStr,
        artwork: getImageUri(track.artwork) || PlaceholderImageFile,
        duration: track.duration,
      };
    };

    const unLabeledTracks: PreFormattedBrowserTrack[] = !hasDiscLabel
      ? data.tracks
      : [];
    const groupedTracks: Record<number, PreFormattedBrowserTrack[]> = {};
    if (hasDiscLabel) {
      for (const track of data.tracks) {
        if (typeof track.disc !== "number") unLabeledTracks.push(track);
        else {
          if (!Array.isArray(groupedTracks[track.disc]))
            groupedTracks[track.disc] = [];
          groupedTracks[track.disc]!.push(track);
        }
      }
    }

    const formattedUnLabeledTracks = unLabeledTracks.map(formatTrack);

    const sections: Section[] = Object.entries(groupedTracks).map(
      ([discNumber, discTracks]) => ({
        title: `Disc ${discNumber}`,
        children: discTracks.map(formatTrack),
      }),
    );
    if (sections.length > 0 && unLabeledTracks.length > 0)
      sections.unshift({ children: formattedUnLabeledTracks });

    return {
      path: category === "track" ? "/track" : `/${category}/${id}`,
      title: data.name,
      sections: sections.length > 0 ? sections : undefined,
      children: sections.length === 0 ? formattedUnLabeledTracks : undefined,
    };
  };
}
//#endregion
