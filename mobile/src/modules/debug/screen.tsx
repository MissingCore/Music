// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useCallback } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

import { pickDirectory } from "~/lib/file-system";
import { LegendList } from "~/components/Base/LegendList";
import { Button } from "~/components/Form/Button";
import { StyledText } from "~/components/Typography/StyledText";
import { debugStore, useDebugStore } from "./store";

const WrappedSafeAreaView = withUniwind(SafeAreaView);

export default function Debug() {
  const events = useDebugStore((s) => s.mediaCallbackEvents);

  const clearLogs = useCallback(() => {
    debugStore.setState({ mediaCallbackEvents: [] });
  }, []);

  const exportLogs = useCallback(async () => {
    const dir = await pickDirectory();
    const debugFile = dir.createFile(
      "missingcore_music_debug-media-callback-events",
      "text/plain",
    );
    await debugFile.write(
      JSON.stringify(debugStore.getState().mediaCallbackEvents),
    );
    toast("Debug file created");
  }, []);

  return (
    <WrappedSafeAreaView className="grow">
      <View className="flex-row gap-2 p-4">
        <Button onPress={clearLogs} className="flex-1 bg-error">
          <StyledText className="text-onError">Clear</StyledText>
        </Button>
        <Button onPress={exportLogs} className="flex-1 bg-secondary">
          <StyledText className="text-onSecondary">Export</StyledText>
        </Button>
      </View>

      <LegendList
        data={events}
        keyExtractor={(_, index) => `${index}`}
        renderItem={({ item }) => (
          <StyledText className="text-xs">{JSON.stringify(item)}</StyledText>
        )}
        contentContainerClassName="gap-1.5 p-4 pb-64"
      />
    </WrappedSafeAreaView>
  );
}
