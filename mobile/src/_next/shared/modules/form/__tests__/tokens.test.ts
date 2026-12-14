// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import * as v from "valibot";

import { Validator } from "../tokens";

describe("Validator", () => {
  const safeParse = <T>(validator: keyof typeof Validator, value: T) =>
    v.safeParse(Validator[validator], value);

  describe("NonEmptyString", () => {
    test("trims non-empty values", () => {
      expect(safeParse("NonEmptyString", "  value  ").output).toBe("value");
    });

    test("reject on empty value", () => {
      ["", " "].forEach((entry) =>
        expect(safeParse("NonEmptyString", entry).success).toBe(false),
      );
    });
  });

  describe("NullableString", () => {
    test("returns `null` on empty values", () => {
      [null, "", "  "].forEach((entry) =>
        expect(safeParse("NullableString", entry).output).toBe(null),
      );
    });
  });

  describe("RealNumber", () => {
    test("accepts positive integers", () => {
      expect(safeParse("RealNumber", 12).output).toBe(12);
    });

    test("rejects non-real numbers", () => {
      [0, -1, 1.5, Number.NaN].forEach((entry) =>
        expect(safeParse("RealNumber", entry).success).toBe(false),
      );
    });
  });

  describe("NullableRealNumber", () => {
    test("accepts `null`", () => {
      expect(safeParse("NullableRealNumber", null).output).toBe(null);
    });

    test("rejects non-real numbers", () => {
      [0, -1, 1.5, Number.NaN].forEach((entry) =>
        expect(safeParse("NullableRealNumber", entry).success).toBe(false),
      );
    });
  });
});
