// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { importBackup } from "./v1";
import { importLibraryBackupV2 } from "./v2";

/** Based on the picked file, determines which library backup version is used. */
export async function decideLibraryBackupImportVersion(
  jsonContent: Record<string, any>,
) {
  if (jsonContent.version === 2) return importLibraryBackupV2(jsonContent);
  return importBackup(jsonContent);
}
