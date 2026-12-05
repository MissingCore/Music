// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

/** Make all fields required (even nested fields) and removes any `Partial` types. */
export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : Required<T[P]>;
};

/** Return the keys of an object based on it's value type. */
export type KeysOfValue<T extends Record<string, any>, TData> = {
  [K in keyof T]: T[K] extends TData ? K : never;
}[keyof T];
