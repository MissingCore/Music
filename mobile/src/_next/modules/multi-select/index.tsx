// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useBackHandler } from "~/hooks/useBackHandler";

import { BlurContainer } from "~/_next/components/blur-container";
import { IconButton } from "~/_next/components/button-icon";
import { Text } from "~/_next/components/typography";
import { TrackMultiSelect, useTrackMultiSelectStore } from "./store";

interface MultiSelectMenuProps {}

export function MultiSelectMenu(props: MultiSelectMenuProps) {
  const { t } = useTranslation();
  const enabled = useTrackMultiSelectStore((s) => s.enabled);
  const selectedCount = useTrackMultiSelectStore((s) => s.selected.size);

  useBackHandler(
    () => {
      TrackMultiSelect.clear();
      return true;
    },
    [],
    enabled,
  );

  return (
    <View className="h-14 w-full flex-row items-center justify-between gap-4 px-2">
      <BlurContainer className="gap-2 pr-3">
        <IconButton
          icon="close"
          accessibilityLabel={t("form.close")}
          onPress={TrackMultiSelect.clear}
          className="size-9.5"
        />
        <Text
          aria-label={t("template.countSelected", { count: selectedCount })}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {selectedCount}
        </Text>
      </BlurContainer>
      <BlurContainer></BlurContainer>
    </View>
  );
}
