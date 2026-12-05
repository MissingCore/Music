// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

const EmptyItemSymbol = Symbol("empty-item");

export interface EmptyItemObj {
  id: string;
  data: typeof EmptyItemSymbol;
}

/** Helper to render "placeholder" data. */
export const EmptyItem = {
  create(id: string): EmptyItemObj {
    return { id, data: EmptyItemSymbol };
  },

  /** Check if object represents an empty item. */
  is<TData extends Record<string, any>>(
    item: TData | EmptyItemObj,
  ): item is EmptyItemObj {
    return typeof item.id === "string" && item.data === EmptyItemSymbol;
  },

  Component() {
    return <View />;
  },
};
