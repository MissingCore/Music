// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ViewStyle } from "react-native";
import { View } from "react-native";
import { createNanoIconSet } from "react-native-nano-icons";

import { useColor } from "../../context/theme";
import type { AppColor } from "../../context/theme/types";
import glyphMap from "../../../resources/icons/icons.glyphmap.json";

const AppIcons = createNanoIconSet(glyphMap);

export type SupportedIconName = React.ComponentProps<typeof AppIcons>["name"];

interface IconProps {
  name: SupportedIconName;
  size?: number;
  color?: AppColor;
  className?: string;
  style?: ViewStyle;
}

export function Icon({
  name,
  size = 24,
  color = "label",
  className,
  style,
}: IconProps) {
  const iconColor = useColor(color);

  const renderedComponent = (
    <AppIcons
      name={name}
      size={size}
      color={iconColor}
      allowFontScaling={false}
    />
  );

  if (!className && !style) return renderedComponent;
  return (
    <View pointerEvents="none" className={className} style={style}>
      {renderedComponent}
    </View>
  );
}
