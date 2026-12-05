// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import { Icon } from "./_primitives/icon";
import { Text } from "./typography";
import { useTheme } from "../modules/theme";

export function Hint(props: { hint: string | string[] }) {
  const { label: backgroundColor } = useTheme().colors;
  return (
    <View
      style={{ backgroundColor }}
      className="flex-row items-center gap-3 rounded-lg p-3"
    >
      <Icon name="information" size={20} color="background" />
      <Text color="background" className="shrink grow">
        {Array.isArray(props.hint) ? props.hint.join("\n\n") : props.hint}
      </Text>
    </View>
  );
}
