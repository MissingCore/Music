// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { SearchProvider } from "~/_next/shared/modules/search";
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
  setVisibility?: (visible: boolean) => void;
}

export function DBSearchSheet<TScope extends SearchScope>(
  props: DBSearchSheetProps<TScope>,
) {
  return (
    <SearchProvider>
      <Sheet
        ref={props.ref}
        setVisibility={props.setVisibility}
        footer={
          <SheetFooter>
            <DBSearch.Input scopes={props.scopes} />
          </SheetFooter>
        }
      >
        <DBSearch.ResultsList
          CustomList={SheetLegendList}
          scopes={props.scopes}
          resultActions={props.resultActions}
        />
      </Sheet>
    </SearchProvider>
  );
}
