// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ParseKeys } from "i18next";
import { useState } from "react";

import { mutateGuard } from "~/lib/react-query";
import { FlatList } from "~/components/Base/List";
import { CheckboxField } from "~/components/Form/Checkbox";
import { Marquee } from "~/components/Marquee";
import { DetachedSheet } from "~/components/Sheet";
import { SheetButtonGroup } from "~/components/Sheet/SheetButtonGroup";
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

  const inProgress = exportBackup.isPending || importBackup.isPending;

  return (
    <DetachedSheet ref={props.ref} titleKey="feat.backup.title">
      <TStyledText textKey="feat.backup.description" dim className="text-sm" />

      <FlatList
        data={BackupVariantOptions}
        extraData={backupOptions}
        keyExtractor={(id) => id}
        renderItem={({ item: id }) => (
          <CheckboxField
            checked={backupOptions.includes(id)}
            onCheck={() =>
              setBackupOptions((prev) => {
                if (prev.includes(id)) return prev.filter((opt) => opt !== id);
                else return [...prev, id];
              })
            }
          >
            <Marquee color="surfaceContainerLowest">
              <TStyledText textKey={BackupVariantLabels[id]} />
            </Marquee>
          </CheckboxField>
        )}
        className="overflow-hidden rounded-lg bg-surfaceContainerLowest"
        contentContainerClassName="gap-1 p-1"
      />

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
    </DetachedSheet>
  );
}
