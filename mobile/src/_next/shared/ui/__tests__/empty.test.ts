// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { EmptyItem } from "../_primitives/empty";

describe("EmptyItem.is", () => {
  test("created item is identified as an EmptyItemObj", () => {
    expect(EmptyItem.is(EmptyItem.create("empty-item-id"))).toBe(true);
  });

  test("non-EmptyItemObj are identified as invalid", () => {
    [
      { id: "empty-item-id" },
      { data: EmptyItem.create("").data },
      { id: "empty-item-id", data: "empty-item" },
    ].forEach((entry) => expect(EmptyItem.is(entry)).toBe(false));
  });

  test("item created from diferent symbol is invalid", () => {
    [
      { id: "empty-item-id", data: Symbol("different") },
      { id: "empty-item-id", data: Symbol("empty-item") },
    ].forEach((entry) => expect(EmptyItem.is(entry)).toBe(false));
  });
});
