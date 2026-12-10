// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type {
  DefaultOptions,
  QueryExecuteOptions,
  UseMutationResult,
  UseQueryResult,
  UseSuspenseQueryResult,
} from "@tanstack/react-query";
import { QueryClient } from "@tanstack/react-query";

const queryConfig: DefaultOptions = {
  queries: {
    networkMode: "always",
    staleTime: Infinity,
    gcTime: 2.5 * 60 * 1000,
    //? Don't retry query as currently, it looks through our SQLite store.
    retry: false,
  },
  mutations: {
    networkMode: "always",
  },
};

// Create TanStack Query client.
export const queryClient = new QueryClient({ defaultOptions: queryConfig });

/*
  Getting `select` to work with TypeScript:
    - https://stackoverflow.com/a/75788655
*/

/** Prevent "double" submissions w/ `mutation.mutate()`. */
export function mutateGuard<TData, TError, TVariables, TContext>(
  mutation: UseMutationResult<TData, TError, TVariables, TContext>,
  ...args: Parameters<typeof mutation.mutate>
) {
  if (!mutation.isPending) mutation.mutate(...args);
}

/**
 * Helper for invalidating all queries except the "Latest Release" query
 * as that shouldn't ever change in the given app session.
 */
export function clearAllQueries(client: QueryClient = queryClient) {
  client.invalidateQueries({
    // Typically, `false` is never the results when comparing 2 arrays with
    // the "same" content unless they point to the same reference.
    predicate: ({ queryKey }) => queryKey[1] !== "release-notes",
  });
}

/** Extracts the type of the `data` returned from `useQuery`. */
export type ExtractQueryData<
  T extends (
    ...args: any[]
  ) => UseQueryResult<any> | UseSuspenseQueryResult<any>,
> = NonNullable<ReturnType<T>["data"]>;

/**
 * Re-creation of `queryClient.ensureQueryData` as `ensureQueryData` is
 * deprecated.
 */
export function ensureQueryData(
  options: QueryExecuteOptions<any, any, any, any, any>,
) {
  return queryClient.query({ ...options, staleTime: "static" });
}
