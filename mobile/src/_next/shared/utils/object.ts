// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

/** Split an array into "chunks". */
export function chunkArray<T>(arr: T[], chunkSize: number) {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0)
    throw new Error("`chunkSize` must be a positive integer.");

  const chunkedArray: T[][] = [];
  for (let i = 0; i < arr.length; i += chunkSize) {
    chunkedArray.push(arr.slice(i, i + chunkSize));
  }
  return chunkedArray;
}

/**
 * Re-order array content so that when rendered in a list
 * with `numColumns > 1`, it displays in column-major order
 * instead of row-major order.
 */
export function columnMajorOrder<T, TEmpty = undefined>(
  arr: T[],
  opts: {
    numRow: number;
    numCol: number;
    createEmptyItem?: (opts: { row: number; col: number }) => TEmpty;
  },
): Array<T | TEmpty> {
  if (arr.length > opts.numCol * opts.numRow)
    throw new Error("Received more data than what is transformed.");

  const reordered: Array<T | TEmpty> = [];
  for (let row = 0; row < opts.numRow; row++) {
    for (let col = 0; col < opts.numCol; col++) {
      const idx = col * opts.numRow + row;
      if (idx < arr.length) reordered.push(arr[idx]!);
      else reordered.push(opts.createEmptyItem?.({ col, row }) as TEmpty);
    }
  }
  return reordered;
}

/**
 * Returns a partial of `afterObj` such that:
 *  1. `undefined` key-value entries are removed.
 *  2. Key-value entries which appears in `beforeObj` unchanged are removed.
 */
export function getChangedFields<
  TAfter extends Record<string, string | number | boolean | null | undefined>,
  TBefore extends TAfter,
>(beforeObj: TBefore, afterObj: TAfter) {
  return Object.fromEntries(
    Object.entries(afterObj).filter(
      ([key, value]) => value !== undefined && beforeObj[key] !== value,
    ),
  ) as Partial<TAfter>;
}

/** Returns a copy of the array with the value at the specified index moved. */
export function moveArray<T>(arr: T[], movement: { from: number; to: number }) {
  //? Return original array if it's empty or we don't move an item.
  if (arr.length === 0 || movement.from === movement.to) return arr;
  //? Throw error if `movement.from` is out of bound.
  if (movement.from < 0 || movement.from >= arr.length)
    throw new Error("`movement.from` is outside of bound.");

  const copy = [...arr];
  const moved = copy.splice(movement.from, 1);
  //? If `to >= arr.length`, `toSpliced` will behave as an adding function.
  return copy.toSpliced(movement.to, 0, moved[0]!);
}

/** Return object without the specified keys. */
export function omitKeys<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: readonly K[],
) {
  const keySet = new Set(keys);
  return Object.fromEntries(
    Object.entries(obj).filter(([key, _val]) => !keySet.has(key as K)),
  ) as Omit<T, K>;
}

/** Return object with only the specified keys. */
export function pickKeys<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: readonly K[],
) {
  const keySet = new Set(keys);
  return Object.fromEntries(
    Object.entries(obj).filter(([key, _val]) => keySet.has(key as K)),
  ) as Pick<T, K>;
}
