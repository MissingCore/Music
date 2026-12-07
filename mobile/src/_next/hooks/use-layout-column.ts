// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useViewPreferenceStore } from "~/stores/ViewPreference/store";
import type { LayoutOption } from "~/stores/ViewPreference/constants";

import type { ColumnOptions } from "~/_next/shared/hooks/use-column";
import { useColumn } from "~/_next/shared/hooks/use-column";

const DEFAULT_LAYOUT_OPTS: Record<LayoutOption, ColumnOptions> = {
  compactGrid: { minCols: 3 },
  grid: { minCols: 2 },
  list: { minCols: 1 },
};

/** Returns column count + width based on user preference on layout sizes. */
export function useLayoutColumn(layout: LayoutOption) {
  const minWidth = useViewPreferenceStore((s) => s[`${layout}Size`]);
  return useColumn(minWidth, DEFAULT_LAYOUT_OPTS[layout]);
}
