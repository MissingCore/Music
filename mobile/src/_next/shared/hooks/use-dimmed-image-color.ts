// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getDominantColor } from "@missingcore/native-utils/color";
import { colord } from "colord";
import { useEffect, useMemo } from "react";

import { useColor } from "../modules/theme";
import type { HexColor } from "../modules/theme/types";
import { atom, useAtom } from "../utils/atom";
import { BoundedMap } from "../utils/bounded-map";
import { clampLightness } from "../utils/color";
import { isString } from "../utils/validation";

const colorCacheAtom = atom(new BoundedMap<string, HexColor>(100));
function cacheColor(src: string, color: HexColor) {
  colorCacheAtom.set((data) => {
    const nextData = new BoundedMap(100, data);
    nextData.set(src, color);
    return nextData;
  });
}

/** Returns the dominant color of an image, clamped to a brightness of 75%. */
export function useDimmedImageColor(src: unknown) {
  const background = useColor("background");
  const fallbackColor = useMemo(
    () => clampLightness(colord(background)).toHex() as HexColor,
    [background],
  );
  const cachedColor = useAtom(colorCacheAtom, (data) =>
    isString(src) ? data.get(src) : undefined,
  );

  useEffect(() => {
    if (!isString(src) || colorCacheAtom.get().has(src)) return;
    getDominantColor(src)
      .then((color) => {
        const dimmedColor = clampLightness(colord(color)).toHex();
        cacheColor(src, dimmedColor as HexColor);
      })
      .catch((e: Error) => console.warn("[useDimmedImageColor]", e.message));
  }, [src]);

  return !isString(src) ? fallbackColor : (cachedColor ?? fallbackColor);
}
