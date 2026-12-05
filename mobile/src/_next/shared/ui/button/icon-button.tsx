// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useBlurStyle } from "../_primitives/blur";
import type { SupportedIconName } from "../_primitives/icon";
import { Icon } from "../_primitives/icon";
import type { RippleProps } from "../_primitives/ripple";
import { Ripple, FilledRipple } from "../_primitives/ripple";
import type { AppColor } from "../../modules/theme/types";
import { cn } from "../../modules/theme/utils";

export interface IconButtonProps extends Omit<RippleProps, "children"> {
  accessibilityLabel: string;
  icon: SupportedIconName;
  filled?: boolean;
  iconColor?: AppColor;
}

export function IconButton({
  icon,
  filled = false,
  iconColor = "label",
  className,
  ...props
}: IconButtonProps) {
  const WrapperComponent = filled ? FilledRipple : Ripple;
  return (
    <WrapperComponent
      {...props}
      className={cn(
        "size-11 items-center justify-center rounded-full",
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
