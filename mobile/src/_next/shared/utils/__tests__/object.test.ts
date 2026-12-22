// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import {
  chunkArray,
  columnMajorOrder,
  getChangedFields,
  moveArray,
  omitKeys,
  pickKeys,
} from "../object";

describe("chunkArray", () => {
  test("splits into chunks and keeps the remainder", () => {
    expect(chunkArray([0, 1, 2, 3, 4], 2)).toEqual([[0, 1], [2, 3], [4]]);
  });

  test("returns one chunk when the size exceeds the array length", () => {
    const arr = [0, 1, 2, 3, 4, 5];
    expect(chunkArray(arr, 10)).toEqual([arr]);
  });

  test("returns no chunks for an empty array", () => {
    expect(chunkArray([], 10)).toEqual([]);
  });

  test("accepts a chunk size of 1", () => {
    expect(chunkArray([0, 1], 1)).toEqual([[0], [1]]);
  });

  test("requires a positive integer chunk size", () => {
    expect(() => chunkArray([], 0)).toThrow();
    expect(() => chunkArray([], -1)).toThrow();
    expect(() => chunkArray([], 1.5)).toThrow();
  });
});

describe("columnMajorOrder", () => {
  test("reorder array in column major order", () => {
    expect(
      columnMajorOrder([1, 2, 3, 4, 5, 6, 7, 8, 9], { numCol: 3, numRow: 3 }),
    ).toEqual([1, 4, 7, 2, 5, 8, 3, 6, 9]);
  });

  test("no changes if `numCol` or `numRow` is 1", () => {
    const data = [1, 2];

    expect(columnMajorOrder(data, { numCol: 1, numRow: 2 })).toEqual(data);
    expect(columnMajorOrder(data, { numCol: 2, numRow: 1 })).toEqual(data);
  });

  test("include empty slots in result", () => {
    expect(
      columnMajorOrder([1, 2, 3, 4, 5, 6, 7], { numCol: 3, numRow: 3 }),
    ).toEqual([1, 4, 7, 2, 5, undefined, 3, 6, undefined]);
  });

  test("throws if we pass more data than expected", () => {
    expect(() => columnMajorOrder([1, 2], { numCol: 1, numRow: 1 })).toThrow();
  });
});

describe("getChangedFields", () => {
  const beforeObj = { a: 1, b: "2", c: false, d: true, e: null };

  test("returns all fields when every value has changed", () => {
    const afterObj = { a: 2, b: "3" };
    const result = getChangedFields(beforeObj, afterObj);

    expect(result).toEqual(afterObj);
    expect(result).not.toBe(afterObj);
  });

  test("excludes fields with undefined values or unchanged values", () => {
    const afterObj = { a: 1, b: "3", c: false, d: undefined, e: null };

    // @ts-expect-error - Ignore type-error on `beforeObj`.
    expect(getChangedFields(beforeObj, afterObj)).toEqual({ b: "3" });
  });

  test("returns an empty object when no fields changed", () => {
    expect(getChangedFields(beforeObj, beforeObj)).toEqual({});
  });
});

describe("moveArray", () => {
  test("moves values to specified indices", () => {
    expect(moveArray([0, 1, 2, 3, 4, 5], { from: 2, to: 5 })).toEqual([
      0, 1, 3, 4, 5, 2,
    ]);
    expect(moveArray([0, 1, 2, 3, 4, 5], { from: 5, to: 2 })).toEqual([
      0, 1, 5, 2, 3, 4,
    ]);
    expect(moveArray([0, 1, 2, 3, 4, 5], { from: 5, to: 0 })).toEqual([
      5, 0, 1, 2, 3, 4,
    ]);
  });

  test("moves the value to the end when `to` exceeds the array length", () => {
    expect(moveArray([0, 1, 2, 3, 4, 5], { from: 1, to: 10 })).toEqual([
      0, 2, 3, 4, 5, 1,
    ]);
  });

  test("returns an empty array unchanged", () => {
    const arr: unknown[] = [];
    expect(moveArray(arr, { from: 1, to: 2 })).toBe(arr);
  });

  test("does not move an item when `from` equals `to`", () => {
    const arr = [0, 1, 2, 3, 4, 5];
    expect(moveArray(arr, { from: 0, to: 0 })).toBe(arr);
    expect(moveArray(arr, { from: 1, to: 1 })).toBe(arr);
    expect(moveArray(arr, { from: 5, to: 5 })).toBe(arr);
  });

  test("throws an error when `from` is outside the array bounds", () => {
    expect(() => moveArray([0, 1], { from: -1, to: 2 })).toThrow();
    expect(() => moveArray([0, 1], { from: 3, to: 2 })).toThrow();
  });
});

describe("omitKeys", () => {
  test("returns object with specified keys excluded", () => {
    expect(omitKeys({ a: 1, b: 2, c: 3, d: 4 }, ["b", "d"])).toEqual({
      a: 1,
      c: 3,
    });
  });

  test("returns an equal object when no keys are omitted", () => {
    const obj = { a: 1, b: 2, c: 3, d: 4 };
    expect(omitKeys(obj, [])).toEqual(obj);
  });
});

describe("pickKeys", () => {
  test("returns object with specified keys included", () => {
    expect(pickKeys({ a: 1, b: 2, c: 3, d: 4 }, ["b", "d"])).toEqual({
      b: 2,
      d: 4,
    });
  });

  test("returns an empy object when no keys are picked", () => {
    const obj = { a: 1, b: 2, c: 3, d: 4 };
    expect(pickKeys(obj, [])).toEqual({});
  });
});
