// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, View } from "react-native";

import { clearAllQueries } from "~/lib/react-query";
import { useInputForm } from "~/modules/form/useInputForm";
import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { useTheme } from "~/_next/shared/modules/theme";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { Ripple } from "~/_next/shared/ui/_primitives/ripple";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import { TextInput } from "~/_next/shared/ui/input";
import { Marquee } from "~/_next/shared/ui/marquee";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import {
  Sheet,
  SheetFooter,
  SheetLegendList,
} from "~/_next/shared/ui/overlay/sheet";
import { Text } from "~/_next/shared/ui/typography";
import { wait } from "~/_next/shared/utils/promise";
import { FavoritesPlaylistKey } from "../../tokens";
import { sanitizePlaylistName } from "../../utils";

interface PlaylistSheetBaseProps {
  ref: SheetRef;
  initiallyInLists?: string[];
  onToggleInPlaylist: (playlistName: string, remove: boolean) => Promise<void>;
  /** Called when the sheet dismisses. */
  onResolve?: () => void | Promise<void>;
}

export function PlaylistSheetBase({
  ref,
  initiallyInLists,
  onToggleInPlaylist,
  onResolve,
}: PlaylistSheetBaseProps) {
  const { data: playlistNames } = useQuery({
    queryKey: q.playlist.ids(),
    queryFn: LocalMediaAdapter.playlist.ids,
  });
  const [inLists, setInLists] = useState(new Set<string>());

  useEffect(() => {
    setInLists(new Set(initiallyInLists ?? []));
  }, [initiallyInLists]);

  const handleToggleInPlaylist = useCallback(
    async (playlistName: string, remove: boolean, propagteError = false) => {
      try {
        await onToggleInPlaylist(playlistName, remove);
        setInLists((prev) => {
          const updatedList = new Set(prev);
          const remove = updatedList.has(playlistName);
          updatedList[remove ? "delete" : "add"](playlistName);
          return updatedList;
        });
      } catch (err) {
        if (propagteError) throw err;
      }
    },
    [onToggleInPlaylist],
  );

  const handleCreatedPlaylist = useCallback(
    async (playlistName: string) => {
      try {
        await LocalMediaAdapter.playlist.create({ name: playlistName });
        await handleToggleInPlaylist(playlistName, false, true);
        clearAllQueries();
      } catch (err) {
        //? We still want to clear all queries in case creating a playlist succeeds
        //? but `handleToggleInPlaylist` fails (so that we can't re-create the
        //? playlist and fail due to the playlist already existing).
        clearAllQueries();
        throw err;
      }
    },
    [handleToggleInPlaylist],
  );

  const onResolveAddAction = useCallback(async () => {
    await onResolve?.();
    await wait(1);
    clearAllQueries();
  }, [onResolve]);

  return (
    <Sheet
      ref={ref}
      footer={
        <CreateForm
          listEntries={playlistNames ?? []}
          disabled={playlistNames === undefined}
          handleCreatedPlaylist={handleCreatedPlaylist}
        />
      }
      onCleanup={onResolveAddAction}
    >
      <SheetLegendList
        role="group"
        data={playlistNames}
        extraData={inLists}
        keyExtractor={(id) => id}
        renderItem={({ item: name }) => {
          const checked = inLists.has(name);
          return (
            <Ripple
              role="checkbox"
              accessibilityState={{ checked }}
              onPress={() => handleToggleInPlaylist(name, inLists.has(name))}
              className="min-h-12 flex-row items-center justify-between gap-2 rounded-lg p-3"
            >
              <Marquee>
                <Text>{name}</Text>
              </Marquee>
              <Icon name={checked ? "check" : "add"} />
            </Ripple>
          );
        }}
        contentContainerClassName={
          playlistNames?.length === 0 ? "pb-0" : undefined
        }
      />
    </Sheet>
  );
}

function CreateForm(props: {
  listEntries: string[];
  disabled: boolean;
  handleCreatedPlaylist: (playlistName: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const { secondaryBackground } = useTheme().colors;
  const inputForm = useInputForm({
    onSubmit: props.handleCreatedPlaylist,
    onError: (trimmedName) => {
      console.warn(`Failed to create playlist: ${trimmedName}`);
      toast.tError("err.flow.generic.brief");
    },
    onConstraints: (trimmedName) => {
      let isUnique = false;
      try {
        const sanitized = sanitizePlaylistName(trimmedName);
        isUnique =
          sanitized !== FavoritesPlaylistKey &&
          !props.listEntries.includes(sanitized);
      } catch {}
      return isUnique;
    },
  });

  return (
    <SheetFooter className="p-2 pt-0">
      <View
        className="flex-row items-center overflow-hidden rounded-full"
        style={{ backgroundColor: secondaryBackground }}
      >
        <TextInput
          editable={!props.disabled && !inputForm.isSubmitting}
          value={inputForm.value}
          onChangeText={inputForm.onChange}
          className="h-12 shrink grow"
        />
        <IconButton
          icon="add"
          accessibilityLabel={t("form.create")}
          onPress={async () => {
            Keyboard.dismiss();
            await inputForm.onSubmit();
          }}
          disabled={!inputForm.canSubmit || inputForm.isSubmitting}
          filled
          color="accent"
          size="lg"
          className="disabled:opacity-25"
        />
      </View>
    </SheetFooter>
  );
}
