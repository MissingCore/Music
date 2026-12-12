// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { containSorter } from "../utils";

describe("containSorter", () => {
  test("filters matches and prioritizes values starting with the query", () => {
    const items = [
      { name: "The Album", artist: "First Artist" },
      { name: "Live Album", artist: "Second Artist" },
      { name: "Album", artist: "Third Artist" },
    ];

    expect(containSorter(items, "album", ["name"])).toEqual([
      { name: "Album", artist: "Third Artist" },
      { name: "The Album", artist: "First Artist" },
      { name: "Live Album", artist: "Second Artist" },
    ]);
  });

  test("searches every provided key case-insensitively", () => {
    const items = [
      { name: "Blue Song", album: "Green" },
      { name: "Song One", album: "Blue" },
      { name: "Unrelated", album: "Red" },
    ];

    expect(containSorter(items, "BLUE", ["name", "album"])).toEqual([
      { name: "Blue Song", album: "Green" },
      { name: "Song One", album: "Blue" },
    ]);
  });

  test("trims the query before searching", () => {
    const items = [{ name: "Album" }, { name: "Live Album" }];

    expect(containSorter(items, " album ", ["name"])).toEqual([
      { name: "Album" },
      { name: "Live Album" },
    ]);
  });

  test("returns the original list for an empty query", () => {
    const items = [{ name: "One" }, { name: "Two" }];

    expect(containSorter(items, "   ", ["name"])).toBe(items);
  });

  test("returns an empty array when nothing matches", () => {
    expect(
      containSorter([{ name: "One" }, { name: "Two" }], "three", ["name"]),
    ).toEqual([]);
  });

  test("ignores non-string values", () => {
    const items = [{ name: null }, { name: 42 }, { name: "The Album" }];

    expect(containSorter(items, "album", ["name"])).toEqual([
      { name: "The Album" },
    ]);
  });
});
