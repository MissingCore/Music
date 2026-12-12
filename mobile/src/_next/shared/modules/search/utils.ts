// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Return entries whose value at the given key contains the query, priortizing
 * the values that starts with the query (both with case-insensitivity).
 */
export function containSorter<TData extends Record<string, any>>(
  sortedList: TData[],
  query: string,
  keys: Array<keyof TData>,
) {
  const _query = query.toLocaleLowerCase().trim();
  if (_query === "") return sortedList;

  const prefixMatches: TData[] = [];
  const otherMatches: TData[] = [];

  for (const item of sortedList) {
    let containsQuery = false;
    let startsWithQuery = false;

    for (const key of keys) {
      const value = item[key];
      if (typeof value !== "string") continue;
      //? Checking index may be faster than doing both `startsWith` & `includes`.
      const matchIndex = value.toLocaleLowerCase().indexOf(_query);
      if (matchIndex === 0) {
        startsWithQuery = true;
        break;
      }
      if (matchIndex !== -1) containsQuery = true;
    }

    if (startsWithQuery) prefixMatches.push(item);
    else if (containsQuery) otherMatches.push(item);
  }

  return prefixMatches.concat(otherMatches);
}
