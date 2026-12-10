// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ParseKeys } from "i18next";
import { useState } from "react";
import { View } from "react-native";

import { mutateGuard } from "~/lib/react-query";
import { ScrollView } from "~/components/Base/ScrollView";
import { CheckboxField } from "~/components/Form/Checkbox";
import { Marquee } from "~/components/Marquee";
import { DetachedSheet } from "~/components/Sheet";
import { SheetButtonGroup } from "~/components/Sheet/SheetButtonGroup";
import { useEnableSheetScroll } from "~/components/Sheet/useEnableSheetScroll";
import type { TrueSheetRef } from "~/components/Sheet/useSheetRef";
import { TStyledText } from "~/components/Typography/StyledText";
import type { BackupVariant } from "./orchestrator";
import { useUnifiedBackupExport, useUnifiedBackupImport } from "./orchestrator";

const BackupVariantOptions: BackupVariant[] = [
  "library",
  "lyric-provider",
  "recap",
];

const BackupVariantLabels: Record<BackupVariant, ParseKeys> = {
  library: "term.library",
  "lyric-provider": "feat.lyrics.extra.providers",
  recap: "feat.recap.title",
};

export function UnifiedBackupSheet(props: { ref: TrueSheetRef }) {
  const [backupOptions, setBackupOptions] = useState<BackupVariant[]>([]);
  const exportBackup = useUnifiedBackupExport();
  const importBackup = useUnifiedBackupImport();
  const sheetListHandlers = useEnableSheetScroll(true);

  const inProgress = exportBackup.isPending || importBackup.isPending;

  return (
    <DetachedSheet
      ref={props.ref}
      titleKey="feat.backup.title"
      contentContainerClassName="pb-0"
    >
      <ScrollView {...sheetListHandlers} contentContainerClassName="gap-6 pb-4">
        <TStyledText
          textKey="feat.backup.description"
          dim
          className="text-sm"
        />

        <View className="gap-1 overflow-hidden rounded-lg bg-surfaceContainerLowest p-1">
          {BackupVariantOptions.map((id) => (
            <CheckboxField
              key={id}
              checked={backupOptions.includes(id)}
              onCheck={() =>
                setBackupOptions((prev) => {
                  if (prev.includes(id))
                    return prev.filter((opt) => opt !== id);
                  else return [...prev, id];
                })
              }
            >
              <Marquee color="surfaceContainerLowest">
                <TStyledText textKey={BackupVariantLabels[id]} />
              </Marquee>
            </CheckboxField>
          ))}
        </View>

        <SheetButtonGroup
          leftButton={{
            textKey: "feat.backup.extra.export",
            onPress: () => mutateGuard(exportBackup, backupOptions),
            disabled: backupOptions.length === 0 || inProgress,
          }}
          rightButton={{
            textKey: "feat.backup.extra.import",
            onPress: () => mutateGuard(importBackup, undefined),
            disabled: inProgress,
          }}
        />
      </ScrollView>
    </DetachedSheet>
  );
}
