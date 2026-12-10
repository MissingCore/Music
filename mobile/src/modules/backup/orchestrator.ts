// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import type { Directory } from "expo-file-system";

import { pickDirectory } from "~/lib/file-system";
import { exportRecapBackup } from "~/modules/insights/helpers/backupRecap";
import { exportLyricProviderBackup } from "~/modules/lyric/helpers/backupLyricProvider";
import { exportLibraryBackupV2 } from "./JSON/v2";

type BackupVariant = "library" | "lyric-provider" | "recap";

const ExportOption: Record<BackupVariant, (dir: Directory) => Promise<void>> = {
  library: exportLibraryBackupV2,
  "lyric-provider": exportLyricProviderBackup,
  recap: exportRecapBackup,
};

/** Exports backup of specific features. */
async function exportBackups(options: BackupVariant[]) {
  if (options.length === 0) throw new Error("No backup options selected.");

  // User selects location to save this backup file.
  const dir = await pickDirectory();

  for (const option of options) {
    try {
      await ExportOption[option](dir);
    } catch {
      toast.error(`Failed to export backup: "${option}"`);
    }
  }
}
