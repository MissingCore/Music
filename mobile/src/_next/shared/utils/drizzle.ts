// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { SQLWrapper } from "drizzle-orm";
import { sql } from "drizzle-orm";
import type { AnySQLiteColumn, SQLiteColumn } from "drizzle-orm/sqlite-core";

/** Operations passed to `where` clause. */
export type DrizzleFilter = Array<SQLWrapper | undefined>;

//#region Custom Filters
//? Ref: https://orm.drizzle.team/docs/sql#sql-in-orderby

/**
 * Case-insensitive `asc` function. If 2 values are the "same", the
 * uppercase one comes first.
 */
export const iAsc = (column: AnySQLiteColumn | SQLiteColumn | SQLWrapper) =>
  sql`${column} COLLATE NOCASE ASC, ${column} ASC`;

/**
 * Case-insensitive `desc` function. If 2 values are the "same", the
 * lowercase one comes first.
 */
export const iDesc = (column: AnySQLiteColumn | SQLiteColumn | SQLWrapper) =>
  sql`${column} COLLATE NOCASE DESC, ${column} DESC`;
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
