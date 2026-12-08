// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { t } from "i18next";

import { ReservedNames } from "./tokens";

/**
 * Returns sanitize playlist name after checking to see if it's valid based
 * on other metrics. Throws error on failure.
 *
 * **Notably, this excludes the key for the "Favorite Tracks" playlist, which
 * should be handled separately.**
 */
export function sanitizePlaylistName(name: string) {
  const sanitized = name.trim();

  let errMsg: string | undefined;
  if (ReservedNames.has(sanitized)) errMsg = t("err.msg.usedName");
  if (sanitized.length === 0) errMsg = t("err.msg.noContent");

  if (errMsg !== undefined) throw new Error(errMsg);

  return sanitized;
}
