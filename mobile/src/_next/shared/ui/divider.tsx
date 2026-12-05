// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import { useColor } from "../context/theme";
import type { AppColor } from "../context/theme/types";
import { cn } from "../context/theme/utils";

interface DividerProps {
  color?: AppColor;
  className?: string;
}

export function Divider({ color = "separator", className }: DividerProps) {
  const backgroundColor = useColor(color);
  return (
    <View
      style={{ backgroundColor }}
      className={cn("h-px w-full rounded-full", className)}
    />
  );
}
