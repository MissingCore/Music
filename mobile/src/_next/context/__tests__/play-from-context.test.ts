// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { PlayFromSource } from "~/_next/constants/media";
import { arePlayFromSourceEqual } from "../play-from-context";

describe("arePlayFromSourceEqual", () => {
  test("identify PlayFromSource as the same", () => {
    expect(
      arePlayFromSourceEqual(
        { type: "album", id: "1" },
        { type: "album", id: "1" },
      ),
    ).toBe(true);
  });

  test("identify PlayFromSource as different", () => {
    (
      [
        [
          { type: "album", id: "1" },
          { type: "album", id: "2" },
        ],
        [
          { type: "album", id: "1" },
          { type: "artist", id: "1" },
        ],
        [undefined, { type: "album", id: "1" }],
      ] satisfies Array<[PlayFromSource | undefined, PlayFromSource]>
    ).forEach(([src1, src2]) =>
      expect(arePlayFromSourceEqual(src1, src2)).toBe(false),
    );
  });
});
