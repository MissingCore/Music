// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useNavigation } from "@react-navigation/native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useBackHandler } from "~/hooks/useBackHandler";

import { BlurContainer } from "~/_next/components/blur-container";
import { IconButton } from "~/_next/components/button-icon";
import { ConfirmAction } from "~/_next/components/confirm-action";
import { Text } from "~/_next/components/typography";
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

  useBackHandler(
    () => {
      MultiSelect.clear();
      return true;
    },
    [],
    active,
  );

  return (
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
          />
        </ConfirmAction>
      </BlurContainer>
    </View>
  );
}
