// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useMutation } from "@tanstack/react-query";
import type { Directory } from "expo-file-system";

import { pickDirectory, pickFiles } from "~/lib/file-system";
import { clearAllQueries } from "~/lib/react-query";
import { isRecord } from "~/utils/validation";
import {
  exportRecapBackup,
  importRecapBackup,
} from "~/modules/insights/helpers/backupRecap";
import {
  exportLyricProviderBackup,
  importLyricProviderBackup,
} from "~/modules/lyric/helpers/backupLyricProvider";
import { importBackup } from "./JSON/v1";
import { exportLibraryBackupV2, importLibraryBackupV2 } from "./JSON/v2";

export type BackupVariant = "library" | "lyric-provider" | "recap";

//#region Export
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

  let failures = 0;
  for (const option of options) {
    try {
      await ExportOption[option](dir);
    } catch {
      failures++;
      toast.error(`Failed to export backup: "${option}"`);
    }
  }

  if (failures === 0) toast.t("feat.backup.extra.exportSuccess");
}
//#endregion

//#region Import
/** Handles importing backups based on the read file. */
async function importBackups() {
  const backupFiles = await pickFiles([
    "application/json",
    "application/octet-stream",
  ]);
  if (backupFiles.length === 0) throw new Error("No backup files selected.");

  let failures = 0;
  for (const file of backupFiles) {
    let jsonContent: any;
    try {
      // Ensure a JSON object is returned.
      jsonContent = await file.json();
      if (!isRecord(jsonContent)) throw new Error();

      if (Array.isArray(jsonContent.backup)) {
        if (jsonContent.backup.length === 0) continue;

        //? "Recap" & "Lyric Provider" backups both return arrays, with
        //? "Recap" having a `trackUri` field in its items.
        if (jsonContent.backup[0].trackUri) {
          await importRecapBackup(jsonContent);
        } else {
          await importLyricProviderBackup(jsonContent);
        }
      } else {
        //? Otherwise, we assume a "Library" backup.
        if (jsonContent.version === 2) await importLibraryBackupV2(jsonContent);
        else await importBackup(jsonContent);
      }
    } catch {
      failures++;
      toast.error(`Failed to import file: "${file.name}"`);
    }
  }

  if (failures < backupFiles.length) clearAllQueries();
  if (failures === 0) toast.t("feat.backup.extra.importSuccess");
}
//#endregion

//#region Mutations
export function useUnifiedBackupExport() {
  return useMutation({
    mutationFn: exportBackups,
    onError: (err) => toast.error(err.message),
  });
}

export function useUnifiedBackupImport() {
  return useMutation({
    mutationFn: importBackups,
    onError: (err) => toast.error(err.message),
  });
}
//#endregion
