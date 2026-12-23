// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { Resynchronize } from "~/stores/Playback/actions";

import type {
  OnSubmitPlaylist,
  PlaylistForm,
} from "../_components/modify-base";
import { ModifyPlaylistSheetBase } from "../_components/modify-base";

import { clearAllQueries } from "~/lib/react-query";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { useFormContext } from "~/_next/shared/modules/form";
import { TextButton } from "~/_next/shared/ui/button/text-button";
import { ConfirmAction } from "~/_next/shared/ui/overlay/confirm-action";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import { SheetFooter } from "~/_next/shared/ui/overlay/sheet";
import { wait } from "~/_next/shared/utils/promise";

export function EditPlaylistSheet(props: {
  ref: SheetRef;
  _ctx: Omit<PlaylistForm, "initArtwork"> & { id: string };
}) {
  const navigation = useNavigation("Playlist");

  const onUpdatePlaylist: OnSubmitPlaylist = useCallback(
    async (_, { trackIds, ...changes }) => {
      try {
        await LocalMediaAdapter.playlist.update(props._ctx.id, {
          ...changes,
          tracks: trackIds ? trackIds : undefined,
        });

        if (changes.name) {
          await Resynchronize.onRename({
            oldSource: { type: "playlist", id: props._ctx.id },
            newSource: { type: "playlist", id: changes.name },
          });
        }

        props.ref.current?.dismiss();
        if (changes.name) navigation.setParams({ id: changes.name });
        //! FIXME: Clears query after a delay. Otherwise, the "error" flow
        //! triggers before the screen navigates away.
        await wait(250);
        clearAllQueries();
      } catch {
        toast.tError("err.flow.generic.title");
      }
    },
    [navigation, props.ref, props._ctx.id],
  );

  return (
    <ModifyPlaylistSheetBase
      ref={props.ref}
      _ctx={props._ctx}
      onSubmit={onUpdatePlaylist}
      footerAction={
        props._ctx.id !== FavoritesPlaylistKey ? (
          <SheetFooter>
            <DeletePlaylist id={props._ctx.id} />
          </SheetFooter>
        ) : undefined
      }
    />
  );
}

//#region Delete Action
function DeletePlaylist({ id }: { id: string }) {
  const { t } = useTranslation();
  const navigation = useNavigation("Playlist");
  const { isSubmitting, setIsSubmitting } = useFormContext<PlaylistForm>();
  return (
    <ConfirmAction prompt={[t("form.delete")]}>
      <TextButton
        label={t("form.delete")}
        onPress={async () => {
          setIsSubmitting(true);
          try {
            await wait(1);
            await LocalMediaAdapter.playlist.delete(id);
            navigation.goBack();
            //! FIXME: Clears query after a delay. Otherwise, the "error" flow
            //! triggers before the screen navigates away.
            await wait(250);
            clearAllQueries();
          } catch {
            toast.tError("err.flow.generic.title");
          }
          setIsSubmitting(false);
        }}
        disabled={isSubmitting}
        filled
        color="dangerBackground"
        textColor="dangerLabel"
      />
    </ConfirmAction>
  );
}
//#endregion
