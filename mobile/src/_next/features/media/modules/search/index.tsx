// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import {
  useInitialSearchQuery,
  useSearchStore,
} from "~/_next/shared/modules/search";
import { useTheme } from "~/_next/shared/modules/theme";
import { cn } from "~/_next/shared/modules/theme/utils";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import type { LegendListSignature } from "~/_next/shared/ui/_primitives/legend-list";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { Avatar } from "~/_next/shared/ui/avatar";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import { ImageListItem } from "~/_next/shared/ui/image-item";
import { TextInput, useInputRef } from "~/_next/shared/ui/input";
import { Marquee } from "~/_next/shared/ui/marquee";
import { Text, TText } from "~/_next/shared/ui/typography";
import { getSearchResults } from "./utils";
import type {
  SearchCallback,
  SearchResult,
  SearchResults,
  SearchScope,
} from "./types";

type ScopeArray = readonly SearchScope[];

const SEARCH_DEBOUNCE_MS = 300;
const searchQueryKey = (query: string, scopes: ScopeArray) => [
  "search",
  scopes,
  query,
];

/**
 * Debounced search input for querying results in database.
 *
 * **Must be wrapped in `<SearchProvider />`.
 */
export function Input({ scopes }: { scopes: ScopeArray }) {
  const { t } = useTranslation();
  const { secondaryBackground } = useTheme().colors;
  const queryClient = useQueryClient();
  const initialQuery = useInitialSearchQuery();
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const inputRef = useInputRef();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  //? Debounce updating `query` to prevent overloading database with requests.
  const debouncedSetQuery = useCallback(
    (text: string) => {
      clearTimeout(debounceTimerRef.current);
      const sanitizedStr = text.trim();

      //? Skip debounce when query is empty or results are cached.
      if (
        sanitizedStr === "" ||
        queryClient.getQueryData(searchQueryKey(sanitizedStr, scopes)) !==
          undefined
      ) {
        return setQuery(sanitizedStr);
      }

      debounceTimerRef.current = setTimeout(
        () => setQuery(sanitizedStr),
        SEARCH_DEBOUNCE_MS,
      );
    },
    [queryClient, setQuery, scopes],
  );

  return (
    <View
      className="flex-row items-center rounded-full"
      style={{ backgroundColor: secondaryBackground }}
    >
      <Icon name="search" className="pl-3" />
      <TextInput
        ref={inputRef}
        autoFocus
        placeholder={t("feat.search.extra.searchMedia")}
        //? Doesn't need to be controlled as it's only changed here.
        defaultValue={initialQuery}
        onChangeText={debouncedSetQuery}
        className="h-12 shrink grow"
        style={{ textAlignVertical: "center" }}
      />
      <IconButton
        icon="x"
        aria-label={t("form.clear")}
        onPress={() => {
          inputRef.current?.clear();
          clearTimeout(debounceTimerRef.current);
          setQuery("");
        }}
        disabled={query === ""}
        className="mr-0.5 disabled:invisible"
      />
    </View>
  );
}

interface SearchListProps<TScope extends SearchScope> {
  scopes: readonly TScope[];
  resultActions: Pick<SearchCallback, TScope>;

  CustomList?: LegendListSignature;
}

type FormattedResult<TData> = TData & { supporting?: string };

type MixedData =
  | { type: "label"; key: string; data: string }
  | { type: "album"; key: string; data: FormattedResult<SearchResult.Album> }
  | { type: "artist"; key: string; data: FormattedResult<SearchResult.Artist> }
  | {
      type: "playlist";
      key: string;
      data: FormattedResult<SearchResult.Playlist>;
    }
  | { type: "track"; key: string; data: FormattedResult<SearchResult.Track> };

/**
 * List rendering results queried from database.
 *
 * **Must be wrapped in `<SearchProvider />`.
 */
export function ResultsList<TScope extends SearchScope>({
  scopes,
  resultActions,
  CustomList = LegendList,
}: SearchListProps<TScope>) {
  const { t } = useTranslation();
  const query = useSearchStore((s) => s.query);
  const { isPending, data } = useQuery({
    queryKey: searchQueryKey(query, scopes),
    queryFn: () =>
      getSearchResults(query, scopes) as Promise<Partial<SearchResults>>,
    enabled: query !== "",
  });
  const prevResults = useRef<Partial<SearchResults> | undefined>(undefined);
  const colCnt = useLayoutColumn("list").count;

  //? Keep prior query results displayed while we're fetching data for the
  //? new query.
  if (!isPending && prevResults !== data) {
    prevResults.current = data;
  } else if (query === "") {
    prevResults.current = undefined;
  }

  const mergedResults: MixedData[] = useMemo(() => {
    const displayedData = data || prevResults.current;
    if (!displayedData) return [];
    const results: MixedData[] = [];

    const asTuples = Object.entries(displayedData) as Array<[SearchScope, any]>;
    for (const [type, items] of asTuples) {
      results.push({ type: "label", key: type, data: t(`term.${type}s`) });
      for (const item of items) {
        let supporting: string | undefined;
        if (item.artists === null) supporting = "—";
        else if (Array.isArray(item.artists))
          supporting = item.artists.join(", ");
        results.push({ type, key: item.id, data: { ...item, supporting } });
      }
    }

    return results;
  }, [t, data]);

  return (
    <CustomList
      numColumns={colCnt}
      data={mergedResults}
      keyExtractor={(item) => `${item.type}-${item.key}`}
      renderItem={({ item: { type, data } }) => {
        if (type === "label") {
          return (
            <Marquee wrapperClassName="py-1.5">
              <Text bold size="title1">
                {data}
              </Text>
            </Marquee>
          );
        } else {
          const isArtist = type === "artist";
          const artwork = Array.isArray(data.artwork)
            ? data.artwork[0] || null
            : data.artwork;
          return (
            <ImageListItem
              artwork={null}
              label={data.name}
              supporting={data.supporting}
              // @ts-expect-error - Typing should be correct.
              onPress={() => resultActions[type]?.(data)}
              //! FIXME: Need to support "collage" image for playlist results.
              Leading={
                <Avatar
                  src={artwork}
                  fallback={isArtist ? "face" : "music"}
                  className={cn("size-14 rounded-lg", {
                    "rounded-full": isArtist,
                  })}
                />
              }
              className={cn({ "rounded-full": isArtist })}
            />
          );
        }
      }}
      getItemType={(item) => item.type}
      overrideItemLayout={(layout, { type }) => {
        if (type === "label") layout.span = colCnt;
      }}
      ListEmptyComponent={
        query ? (
          <View className="p-8">
            <TText textKey="err.msg.noResults" center />
          </View>
        ) : undefined
      }
      contentContainerClassName={cn("gap-1.5", {
        "-mt-2": mergedResults.length === 0,
      })}
    />
  );
}
