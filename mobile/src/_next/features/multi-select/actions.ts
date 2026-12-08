// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";

import { db } from "~/db";

import { Queue } from "~/stores/Playback/actions";
import { preferenceStore } from "~/stores/Preference/store";

import { clearAllQueries } from "~/lib/react-query";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { multiSelectStore } from "./store";

export const Selected = {
  /** Resets & close the multi-select menu. */
  clear() {
    multiSelectStore.setState({ active: false, selected: new Set() });
  },

  /** Hide all selected tracks & close multi-select menu. */
  async hide() {
    const selectedIds = Array.from(multiSelectStore.getState().selected);
    // Dismiss multi-select menu while we hide the tracks in the background.
    Selected.clear();
    if (selectedIds.length === 0) return;

    try {
      const tracksToHide = await db.query.tracks.findMany({
        columns: { id: true, name: true, uri: true },
        where: (fields, { inArray }) => inArray(fields.id, selectedIds),
      });
      if (tracksToHide.length === 0) return;
      await LocalMediaAdapter.track.hide(tracksToHide);
      clearAllQueries();
      await Queue.removeIds(selectedIds);
    } catch (err) {
      console.log(err);
      toast.tError("err.flow.generic.title");
    }
  },

  /** Adds or removes tracks from playlist. */
  async updatePlaylist(playlistName: string, remove = false) {
    const selectedIds = multiSelectStore.getState().selected;
    if (selectedIds.size === 0) return "skip";

    try {
      const prevPlaylistTracks = await db.query.tracksToPlaylists.findMany({
        columns: { trackId: true },
        where: (fields, { eq }) => eq(fields.playlistName, playlistName),
        orderBy: (fields, { asc }) => asc(fields.position),
      });

      //? Sets preserve insertion order.
      let newTrackListSet = new Set(prevPlaylistTracks.map((t) => t.trackId));
      if (remove) newTrackListSet = newTrackListSet.difference(selectedIds);
      else {
        //? Extract only the tracks that don't exist in the playlist already.
        const newTrackIds = selectedIds.difference(newTrackListSet);
        //? When `insertAtEndOfPlaylist = true`, insert tracks at the end of the playlist.
        newTrackListSet = new Set(
          preferenceStore.getState().insertAtEndOfPlaylist
            ? [...newTrackListSet, ...newTrackIds]
            : [...newTrackIds, ...newTrackListSet],
        );
      }

      await LocalMediaAdapter.playlist.update(playlistName, {
        tracks: Array.from(newTrackListSet),
      });
      return "success";
    } catch (err) {
      console.log(err);
      return "error";
    }
  },
};
