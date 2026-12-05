// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { colord } from "colord";
import type { ViewProps } from "react-native";

import type { PressableProps } from "./pressable";
import { Pressable } from "./pressable";
import { useColor } from "../../context/theme";
import type { AppColor } from "../../context/theme/types";
import { cn } from "../../context/theme/utils";
import { adjustLightness } from "../../utils/color";

export interface RippleProps extends Omit<
  PressableProps,
  "android_ripple" | "style"
> {
  /** The color of the "surface" the ripple will be on. */
  color?: AppColor;
  /** How transparent the ripple will be. */
  alpha?: number;
  style?: ViewProps["style"];
}

export function Ripple({
  color = "background",
  alpha = 0.4,
  className,
  ...props
}: RippleProps) {
  const rippleColor = useColor(color);
  return (
    <Pressable
      role="button"
      {...props}
      android_ripple={{
        color: adjustLightness(colord(rippleColor), undefined, 25)
          .alpha(alpha)
          .toHex(),
        foreground: true,
      }}
      className={cn("overflow-hidden", className)}
    />
  );
}

export function FilledRipple({ style, ...props }: RippleProps) {
  const backgroundColor = useColor(props.color ?? "background");
  return <Ripple {...props} style={[{ backgroundColor }, style]} />;
}
