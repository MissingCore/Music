// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { ReservedNames } from "../tokens";
import { sanitizePlaylistName } from "../utils";

describe("sanitizePlaylistName", () => {
  test("returns a valid name with surrounding whitespace removed", () => {
    const name = "playlist-name";
    expect(sanitizePlaylistName(name)).toBe(name);
    expect(sanitizePlaylistName(` ${name} `)).toBe(name);
  });

  test("rejects every reserved name", () => {
    Array.from(ReservedNames).forEach((name) =>
      expect(() => sanitizePlaylistName(name)).toThrow(),
    );
  });

  test("rejects reserved names with surrounding whitespace", () => {
    expect(() => sanitizePlaylistName(" Tracks ")).toThrow();
  });

  test("rejects empty and whitespace-only names", () => {
    expect(() => sanitizePlaylistName("")).toThrow();
    expect(() => sanitizePlaylistName(" ")).toThrow();
  });
});
