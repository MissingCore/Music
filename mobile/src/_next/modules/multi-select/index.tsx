// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useBackHandler } from "~/hooks/useBackHandler";

import { BlurContainer } from "~/_next/components/blur-container";
import { IconButton } from "~/_next/components/button-icon";
import { ConfirmAction } from "~/_next/components/confirm-action";
import type { SheetRef } from "~/_next/components/sheet";
import { useSheetRef } from "~/_next/components/sheet";
import { Text } from "~/_next/components/typography";
import { AddToPlaylistsSheetBase } from "~/modules/media/components/AddToPlaylistsSheetBase";
import { MultiSelect, useMultiSelectStore } from "./store";
import { Selected } from "./actions";

interface MultiSelectMenuProps {}

export function MultiSelectListeners() {
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = navigation.addListener("state", MultiSelect.clear);
    return () => unsubscribe();
  }, [navigation]);

  return null;
}

export function MultiSelectMenu(props: MultiSelectMenuProps) {
  const { t } = useTranslation();
  const active = useMultiSelectStore((s) => s.active);
  const selectedCount = useMultiSelectStore((s) => s.selected.size);
  const addToPlaylistsSheetRef = useSheetRef();

  useBackHandler(
    () => {
      MultiSelect.clear();
      return true;
    },
    [],
    active,
  );

  return (
    <>
      <AddToPlaylistSheet ref={addToPlaylistsSheetRef} />
      <View className="h-14 w-full flex-row items-center justify-between gap-4 px-2">
        <BlurContainer className="gap-2 pr-3">
          <IconButton
            icon="close"
            accessibilityLabel={t("form.close")}
            onPress={MultiSelect.clear}
            className="size-9.5"
          />
          <Text
            aria-label={t("template.countSelected", { count: selectedCount })}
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
            className="size-9.5"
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
              className="size-9.5"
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
    <AddToPlaylistsSheetBase
      ref={props.ref}
      onToggleInPlaylist={toggleInPlaylist}
      onResolve={MultiSelect.clear}
    />
  );
}
