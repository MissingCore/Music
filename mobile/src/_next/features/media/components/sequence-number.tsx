// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import { cn } from "~/_next/shared/modules/theme/utils";
import { Text } from "~/_next/shared/ui/typography";

interface SequenceNumberProps {
  value: string | number;
  className?: string;
}

export function SequenceNumber({ value, className }: SequenceNumberProps) {
  return (
    <View
      className={cn(
        "size-14 items-center justify-center overflow-hidden",
        className,
      )}
    >
      <Text style={{ fontVariant: ["tabular-nums"] }}>{value}</Text>
    </View>
  );
}
