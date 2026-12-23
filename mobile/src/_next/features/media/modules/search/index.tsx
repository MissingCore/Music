// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import type { StoreApi } from "zustand";
import { createStore, useStore } from "zustand";

import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import {
  SearchProvider,
  useInitialSearchQuery,
  useSearchStore,
} from "~/_next/shared/modules/search";
import { useTheme } from "~/_next/shared/modules/theme";
import { cn } from "~/_next/shared/modules/theme/utils";
import { FlatList } from "~/_next/shared/ui/_primitives/flat-list";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import type {
  LegendListProps,
  LegendListSignature,
} from "~/_next/shared/ui/_primitives/legend-list";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { Avatar } from "~/_next/shared/ui/avatar";
import { ChipButton } from "~/_next/shared/ui/button/chip-button";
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
import { TrackActions } from "../../components/track-item";

type ScopeArray = readonly SearchScope[];

const SEARCH_DEBOUNCE_MS = 300;
const searchQueryKey = (query: string, scopes: ScopeArray) => [
  "search",
  scopes,
  query,
];

//#region Provider
type SearchFilter = "all" | SearchScope;

interface SearchFiltersStore {
  active: SearchFilter;
  options: SearchFilter[];
  setActiveFilter: (filter: SearchFilter) => void;
  setOptions: (options: SearchFilter[]) => void;
}

const SearchFilterContext = createContext<StoreApi<SearchFiltersStore>>(
  null as never,
);

export function Provider(props: { children: React.ReactNode }) {
  const storeRef = useRef<StoreApi<SearchFiltersStore>>(null);
  if (!storeRef.current) {
    storeRef.current = createStore<SearchFiltersStore>()((set, get) => ({
      active: "all",
      options: [],
      setActiveFilter: (filter) => set({ active: filter }),
      setOptions: (options) => {
        const state = get();
        const optionsUnchanged =
          options.length === state.options.length &&
          options.every((option, index) => option === state.options[index]);
        const active = options.includes(state.active) ? state.active : "all";

        if (optionsUnchanged && active === state.active) return;
        set({ options: optionsUnchanged ? state.options : options, active });
      },
    }));
  }
  return (
    <SearchProvider>
      <SearchFilterContext value={storeRef.current}>
        {props.children}
      </SearchFilterContext>
    </SearchProvider>
  );
}

export function useSearchFiltersStore<T>(
  selector: (state: SearchFiltersStore) => T,
) {
  const store = use(SearchFilterContext);
  return useStore(store, selector);
}
//#endregion

//#region Input
/**
 * Debounced search input for querying results in database.
 *
 * **Must be wrapped in `<DBSearch.Provider />`.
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
//#endregion

//#region Results
interface SearchListProps<TScope extends SearchScope> extends Pick<
  LegendListProps,
  "contentContainerClassName" | "contentContainerStyle"
> {
  scopes: readonly TScope[];
  resultActions: Pick<SearchCallback, TScope>;
  /** Displays track actions when rendering track search results. */
  showTrackActions?: boolean;

  CustomList?: LegendListSignature;
}

type FormattedResult<TData> = TData & { supporting?: string };

type MixedData =
  | { type: "label"; key: string; data: string }
  | { type: "album"; key: string; data: FormattedResult<SearchResult.Album> }
  | { type: "artist"; key: string; data: FormattedResult<SearchResult.Artist> }
  | { type: "folder"; key: string; data: FormattedResult<SearchResult.Folder> }
  | {
      type: "playlist";
      key: string;
      data: FormattedResult<SearchResult.Playlist>;
    }
  | { type: "track"; key: string; data: FormattedResult<SearchResult.Track> };

/**
 * List rendering results queried from database.
 *
 * **Must be wrapped in `<DBSearch.Provider />`.
 */
export function ResultsList<TScope extends SearchScope>({
  scopes,
  resultActions,
  showTrackActions = false,
  CustomList = LegendList,
  contentContainerClassName,
  contentContainerStyle,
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

  const displayedData = useMemo(
    () => (query !== "" ? data || prevResults.current : undefined),
    [query, data],
  );

  //#region Filter Handling
  const activeFilter = useSearchFiltersStore((s) => s.active);
  const setFilterOptions = useSearchFiltersStore((s) => s.setOptions);

  useEffect(() => {
    const availableScopes = Object.keys(displayedData ?? {}) as SearchScope[];
    setFilterOptions(
      availableScopes.length > 0 ? ["all", ...availableScopes] : [],
    );
  }, [setFilterOptions, displayedData]);
  //#endregion

  const mergedResults: MixedData[] = useMemo(() => {
    if (!displayedData) return [];
    const results: MixedData[] = [];

    const asTuples = Object.entries(displayedData) as Array<[SearchScope, any]>;
    for (const [type, items] of asTuples) {
      if (activeFilter !== "all" && activeFilter !== type) continue;
      results.push({ type: "label", key: type, data: t(`term.${type}s`) });
      for (const item of items) {
        let supporting: string | undefined;
        if (item.artists === null) supporting = "—";
        else if (Array.isArray(item.artists))
          supporting = item.artists.join(", ");
        else if (type === "folder") supporting = item.path;
        results.push({
          type,
          key: type === "folder" ? item.path : item.id,
          data: { ...item, supporting },
        });
      }
    }

    return results;
  }, [t, displayedData, activeFilter]);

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
          const artwork =
            (Array.isArray(data.artwork) ? data.artwork[0] : data.artwork) ||
            null;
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
                  fallback={
                    type === "folder"
                      ? "folder"
                      : `glyph-${isArtist ? "face" : "music"}`
                  }
                  className={cn("size-14 rounded-lg", {
                    "rounded-full": isArtist,
                  })}
                />
              }
              Trailing={
                showTrackActions && type === "track" ? (
                  <TrackActions id={data.id} name={data.name} />
                ) : undefined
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
        query && !isPending ? (
          <View className="p-8">
            <TText textKey="err.msg.noResults" center />
          </View>
        ) : undefined
      }
      contentContainerClassName={cn("gap-1.5", contentContainerClassName)}
      contentContainerStyle={contentContainerStyle}
    />
  );
}

//#region Filters
export function SearchFilters(props: { className?: string }) {
  const { t } = useTranslation();
  const options = useSearchFiltersStore((s) => s.options);
  const active = useSearchFiltersStore((s) => s.active);
  const setActive = useSearchFiltersStore((s) => s.setActiveFilter);
  if (options.length === 0) return null;
  return (
    <FlatList
      horizontal
      data={options}
      keyExtractor={(tab) => tab}
      renderItem={({ item: tab }) => {
        const isSelected = active === tab;
        return (
          <ChipButton
            label={t(`term.${tab}`)}
            onPress={() => setActive(tab)}
            disabled={isSelected}
            filled
            color={isSelected ? "accent" : "secondaryBackground"}
            className={cn({ "rounded-sm": !isSelected })}
          />
        );
      }}
      contentContainerClassName={cn("gap-1.5 p-2", props.className)}
    />
  );
}
//#endregion
//#endregion
