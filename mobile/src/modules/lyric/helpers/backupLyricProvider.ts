// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { createId } from "@paralleldrive/cuid2";
import { useMutation } from "@tanstack/react-query";
import type { Directory } from "expo-file-system";
import * as v from "valibot";

import i18next from "~/modules/i18n";
import { lyricStore } from "../core/store";
import { LyricProviderEntrySchema } from "../core/data";

import { pickFile } from "~/lib/file-system";
import { FormSchema } from "~/modules/form/utils";

const BackupSchema = v.object({
  version: FormSchema.RealNumber,
  exportedAt: FormSchema.NonEmptyString,

  backup: v.array(LyricProviderEntrySchema),
});

//#region Export
export async function exportLyricProviderBackup(dir: Directory) {
  const providers = lyricStore.getState().providers;

  // Create a new file in specified directory & write contents.
  const backupFile = dir.createFile(
    "music_lyric_provider_backup",
    "application/json",
  );
  await backupFile.write(
    JSON.stringify({
      version: 1,
      exportedAt: new Date().toString(),

      backup: providers,
    } satisfies v.InferOutput<typeof BackupSchema>),
  );
}
//#endregion

//#region Import
export async function importLyricProviderBackup() {
  const backupFile = await pickFile([
    "application/json",
    "application/octet-stream",
  ]);

  // Read, parse, and validate file contents.
  let _backupContents;
  try {
    // Validate the data structure.
    _backupContents = v.parse(BackupSchema, await backupFile.json());
  } catch {
    throw new Error(i18next.t("err.msg.invalidStructure"));
  }
  const backupContents = _backupContents.backup;

  lyricStore.setState((prev) => ({
    providers: [
      ...prev.providers,
      ...backupContents.map((newProvider) => {
        return { id: createId(), ...newProvider };
      }),
    ],
  }));
}
//#endregion

export const useExportLyricProviderBackup = () => {
  return useMutation({
    mutationFn: exportLyricProviderBackup,
    onSuccess: () => {
      toast.t("feat.backup.extra.exportSuccess");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });
};

export const useImportLyricProviderBackup = () => {
  return useMutation({
    mutationFn: importLyricProviderBackup,
    onSuccess: async () => {
      toast.t("feat.backup.extra.importSuccess");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });
};
