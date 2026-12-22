// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import type { OnSubmitPlaylist, PlaylistForm } from "./_components/modify-base";
import { ModifyPlaylistSheetBase } from "./_components/modify-base";

import { clearAllQueries } from "~/lib/react-query";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { readM3UPlaylist } from "~/_next/features/exports/M3U";
import { useFormContext } from "~/_next/shared/modules/form";
import { TextButton } from "~/_next/shared/ui/button/text-button";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import { SheetFooter } from "~/_next/shared/ui/overlay/sheet";
import { wait } from "~/_next/shared/utils/promise";

export function CreatePlaylistSheet(props: { ref: SheetRef }) {
  const navigation = useNavigation("Playlists");

  const onCreatePlaylist: OnSubmitPlaylist = useCallback(
    async ({ trackIds, ...data }) => {
      try {
        await LocalMediaAdapter.playlist.create({ ...data, tracks: trackIds });

        clearAllQueries();
        props.ref.current?.dismiss();
        navigation.navigate("Playlist", { id: data.name });
      } catch {
        toast.tError("err.flow.generic.title");
      }
    },
    [navigation, props.ref],
  );

  return (
    <ModifyPlaylistSheetBase
      ref={props.ref}
      onSubmit={onCreatePlaylist}
      footerAction={
        <SheetFooter>
          <ImportM3UPlaylist />
        </SheetFooter>
      }
    />
  );
}

//#region Import Action
function ImportM3UPlaylist() {
  const { t } = useTranslation();
  const { setFields, isSubmitting, setIsSubmitting } =
    useFormContext<PlaylistForm>();
  return (
    <TextButton
      label={t("feat.playlist.extra.m3uImport")}
      onPress={async () => {
        setIsSubmitting(true);
        try {
          await wait(1);
          const { name, tracks: playlistTracks } = await readM3UPlaylist();
          await wait(100);
          toast.t("feat.backup.extra.importSuccess");
          setFields((prev) => ({
            name: name || prev.name,
            trackIds: playlistTracks.map((t) => t.id),
          }));
        } catch (err) {
          toast.error((err as Error).message);
        }
        setIsSubmitting(false);
      }}
      disabled={isSubmitting}
      filled
      color="secondaryAccent"
    />
  );
}
//#endregion
