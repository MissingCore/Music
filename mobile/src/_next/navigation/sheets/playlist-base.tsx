// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, View } from "react-native";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";
import { q } from "~/_next/data/key-store";
import { createPlaylist } from "~/data/playlist/api";
import { sanitizePlaylistName } from "~/data/playlist/utils";
import { useTheme } from "~/_next/context/theme-context";

import { clearAllQueries } from "~/lib/react-query";
import { FavoritesPlaylistKey } from "~/_next/constants/media";
import { wait } from "~/_next/utils/promise";
import { cn } from "~/_next/utils/style";
import { IconButton } from "~/_next/components/button-icon";
import { Icon } from "~/_next/components/icon";
import { TextInput } from "~/_next/components/input";
import { Marquee } from "~/_next/components/marquee";
import { Ripple } from "~/_next/components/ripple";
import type { SheetRef } from "~/_next/components/sheet";
import { Sheet, SheetLegendList } from "~/_next/components/sheet";
import { Text } from "~/_next/components/typography";
import { useInputForm } from "~/modules/form/useInputForm";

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
      await createPlaylist({ name: playlistName });
      await handleToggleInPlaylist(playlistName, false, true);
      clearAllQueries();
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
      header={<></>}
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
              className="min-h-12 flex-row items-center justify-between gap-3 rounded-lg p-3"
            >
              <Marquee>
                <Text>{name}</Text>
              </Marquee>
              <Icon name={checked ? "check" : "add"} />
            </Ripple>
          );
        }}
        contentContainerClassName={cn(
          "gap-1.5 p-2",
          playlistNames?.length === 0 && "pb-0",
        )}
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
  const { background, surface, accent } = useTheme().colors;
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
    <View className="p-2 pt-0" style={{ backgroundColor: background }}>
      <View
        className="flex-row items-center overflow-hidden rounded-full"
        style={{ backgroundColor: surface }}
      >
        <TextInput
          editable={!props.disabled && !inputForm.isSubmitting}
          value={inputForm.value}
          onChangeText={inputForm.onChange}
          className="shrink grow px-2"
        />
        <IconButton
          icon="add"
          accessibilityLabel={t("form.create")}
          onPress={async () => {
            Keyboard.dismiss();
            await inputForm.onSubmit();
          }}
          disabled={!inputForm.canSubmit || inputForm.isSubmitting}
          size="lg"
          className="disabled:opacity-25"
          style={{ backgroundColor: accent }}
        />
      </View>
    </View>
  );
}
