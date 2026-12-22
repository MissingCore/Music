// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import {
  Sheet,
  SheetFooter,
  SheetLegendList,
} from "~/_next/shared/ui/overlay/sheet";
import * as DBSearch from ".";
import type { SearchCallback, SearchScope } from "./types";

interface DBSearchSheetProps<TScope extends SearchScope> {
  ref: SheetRef;
  scopes: readonly TScope[];
  resultActions: Pick<SearchCallback, TScope>;
}

export function DBSearchSheet<TScope extends SearchScope>(
  props: DBSearchSheetProps<TScope>,
) {
  return (
    <DBSearch.Provider>
      <Sheet
        ref={props.ref}
        footer={
          <View>
            <DBSearch.SearchFilters />
            <SheetFooter>
              <DBSearch.Input scopes={props.scopes} />
            </SheetFooter>
          </View>
        }
        stackedOffset={52}
      >
        <DBSearch.ResultsList
          CustomList={SheetLegendList}
          scopes={props.scopes}
          resultActions={props.resultActions}
        />
      </Sheet>
    </DBSearch.Provider>
  );
}
