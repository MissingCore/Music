// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useBackHandler } from "~/hooks/useBackHandler";

import { PlaylistSheetBase } from "~/_next/features/media/modules/overlay/playlist-sheet-base";
import { BlurContainer } from "~/_next/shared/ui/blur-container";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import { ConfirmAction } from "~/_next/shared/ui/overlay/confirm-action";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { Text } from "~/_next/shared/ui/typography";
import { useMultiSelectStore } from "./store";
import { Selected } from "./actions";

export function MultiSelectListeners() {
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = navigation.addListener("state", Selected.clear);
    return () => unsubscribe();
  }, [navigation]);

  return null;
}

export function MultiSelectMenu() {
  const { t } = useTranslation();
  const active = useMultiSelectStore((s) => s.active);
  const selectedCount = useMultiSelectStore((s) => s.selected.size);
  const addToPlaylistsSheetRef = useSheetRef();

  useBackHandler(
    () => {
      Selected.clear();
      return true;
    },
    [],
    active,
  );

  return (
    <>
      <AddToPlaylistSheet ref={addToPlaylistsSheetRef} />
      <View className="h-14 w-full flex-row items-center justify-between gap-2 px-1">
        <BlurContainer>
          <IconButton
            icon="close"
            accessibilityLabel={t("form.close")}
            onPress={Selected.clear}
            className="size-10.5"
          />
          <Text
            aria-label={t("template.countSelected", { count: selectedCount })}
            className="pr-3 pl-2"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {selectedCount}
          </Text>
        </BlurContainer>
        <BlurContainer>
          <IconButton
            icon="list-plus"
            accessibilityLabel={t("feat.modalTrack.extra.addToPlaylist")}
            onPress={() => addToPlaylistsSheetRef.current?.present()}
            className="size-10.5"
          />
          <ConfirmAction
            prompt={[
              t("template.entryHide", {
                name: t("plural.track", { count: selectedCount }),
              }),
            ]}
          >
            <IconButton
              icon="eye-2-off-filled"
              accessibilityLabel={t("template.entryHide", {
                name: t("term.tracks"),
              })}
              onPress={Selected.hide}
              className="size-10.5"
            />
          </ConfirmAction>
        </BlurContainer>
      </View>
    </>
  );
}

function AddToPlaylistSheet(props: { ref: SheetRef }) {
  const toggleInPlaylist = useCallback(
    async (playlistName: string, remove = false) => {
      const status = await Selected.updatePlaylist(playlistName, remove);
      if (status !== "success") {
        if (status === "error") toast.tError("err.flow.generic.title");
        throw new Error("Skip selection handling...");
      }
    },
    [],
  );
  return (
    <PlaylistSheetBase
      ref={props.ref}
      onToggleInPlaylist={toggleInPlaylist}
      onResolve={Selected.clear}
    />
  );
}
