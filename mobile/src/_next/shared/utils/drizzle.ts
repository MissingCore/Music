// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { SQLWrapper } from "drizzle-orm";
import { sql } from "drizzle-orm";
import type { AnySQLiteColumn, SQLiteColumn } from "drizzle-orm/sqlite-core";

/** Operations passed to `where` clause. */
export type DrizzleFilter = Array<SQLWrapper | undefined>;

//#region Custom Filters
//#region Patterns
/**
 * Case-insensitive `like` function with default "escaped"
 * character behavior (using `\`).
 */
export const escILike = (
  expression: AnySQLiteColumn | SQLiteColumn | SQLWrapper,
  pattern: string,
) => sql`LOWER(${expression}) LIKE LOWER(${pattern}) ESCAPE '\\'`;

/** Escapes SQLite's wildcard characters (`%`, `_`) with `\`. */
export function escapeWildcard(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}
//#endregion

//#region Sorting
/**
 * Case-insensitive `asc` function. If 2 values are the "same", the
 * uppercase one comes first.
 *
 * Ref: https://orm.drizzle.team/docs/sql#sql-in-orderby
 */
export const iAsc = (column: AnySQLiteColumn | SQLiteColumn | SQLWrapper) =>
  sql`${column} COLLATE NOCASE ASC, ${column} ASC`;

/**
 * Case-insensitive `desc` function. If 2 values are the "same", the
 * lowercase one comes first.
 *
 * Ref: https://orm.drizzle.team/docs/sql#sql-in-orderby
 */
export const iDesc = (column: AnySQLiteColumn | SQLiteColumn | SQLWrapper) =>
  sql`${column} COLLATE NOCASE DESC, ${column} DESC`;
//#endregion
//#endregion

/** Ensures an item is defined or an array has at least 1 item. */
type DefinedResult<TData> = TData extends null | undefined
  ? never
  : TData extends Array<infer TItem>
    ? [TItem, ...TItem[]]
    : TData;

/** Throws specifed error if the query returns no results. */
export async function throwIfNoResults<TData>(
  query: Promise<TData>,
  errMsg = "No results found.",
) {
  const result = await query;
  if (!result || (Array.isArray(result) && result.length === 0)) {
    throw new Error(errMsg);
  }
  return result as DefinedResult<TData>;
}
