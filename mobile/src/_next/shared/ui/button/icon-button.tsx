// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useBlurStyle } from "../_primitives/blur";
import type { SupportedIconName } from "../_primitives/icon";
import { Icon } from "../_primitives/icon";
import type { RippleProps } from "../_primitives/ripple";
import { Ripple, FilledRipple } from "../_primitives/ripple";
import type { AppColor } from "../../modules/theme/types";
import { cn } from "../../modules/theme/utils";

const SIZES_CONFIG = {
  base: { className: "size-11" },
  lg: { className: "size-12" },
} as const;

export interface IconButtonProps extends Omit<RippleProps, "children"> {
  accessibilityLabel: string;
  icon: SupportedIconName;
  filled?: boolean;
  iconColor?: AppColor;
  size?: keyof typeof SIZES_CONFIG;
}

export function IconButton({
  icon,
  filled = false,
  iconColor = "label",
  size = "base",
  className,
  ...props
}: IconButtonProps) {
  const WrapperComponent = filled ? FilledRipple : Ripple;
  return (
    <WrapperComponent
      {...props}
      className={cn(
        "items-center justify-center rounded-full disabled:opacity-25",
        SIZES_CONFIG[size].className,
        className,
      )}
    >
      <Icon name={icon} color={iconColor} />
    </WrapperComponent>
  );
}

export type BlurIconButtonType = Omit<
  IconButtonProps,
  "color" | "iconColor" | "filled"
>;

export function BlurIconButton({ style, ...props }: BlurIconButtonType) {
  const blurStyle = useBlurStyle();
  return (
    <IconButton
      {...props}
      iconColor="#FFF"
      color="#FFF"
      style={[blurStyle, style]}
    />
  );
}
