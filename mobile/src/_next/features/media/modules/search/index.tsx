// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { useSearchStore } from "~/_next/shared/modules/search";
import { useTheme } from "~/_next/shared/modules/theme";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import { TextInput, useInputRef } from "~/_next/shared/ui/input";
import type { SearchScope } from "./types";

const SEARCH_DEBOUNCE_MS = 300;
const queryKey = (query: string, scopes: SearchScope[]) => [
  "search",
  scopes,
  query,
];

export function DebouncedSearchInput({ scopes }: { scopes: SearchScope[] }) {
  const { t } = useTranslation();
  const { secondaryBackground } = useTheme().colors;
  const queryClient = useQueryClient();
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const inputRef = useInputRef();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  //? Debounce updating `query` to prevent overloading database with requests.
  const debouncedSetQuery = useCallback(
    (text: string) => {
      clearTimeout(debounceTimerRef.current);

      //? Skip debounce when query is empty or results are cached.
      if (
        text.trim() === "" ||
        queryClient.getQueryData(queryKey(text, scopes)) !== undefined
      ) {
        return setQuery(text);
      }

      debounceTimerRef.current = setTimeout(
        () => setQuery(text),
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
        defaultValue={query}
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
        disabled={query.trim() === ""}
        className="mr-0.5 disabled:invisible"
      />
    </View>
  );
}
