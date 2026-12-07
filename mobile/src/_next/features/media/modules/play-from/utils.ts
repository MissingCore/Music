// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { PlayFromSource } from "../../types";

const PlayFromSourceKey = ["id", "type"] as const;

export function arePlayFromSourceEqual(
  source1: PlayFromSource | undefined,
  source2: PlayFromSource,
) {
  if (!source1) return false;
  return PlayFromSourceKey.every((key) => source1[key] === source2[key]);
}
