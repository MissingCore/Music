// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { SupportedIconName } from "../_primitives/icon";
import { Icon } from "../_primitives/icon";
import type { RippleProps } from "../_primitives/ripple";
import { Ripple, FilledRipple } from "../_primitives/ripple";
import { Text } from "../typography";
import type { AppColor } from "../../modules/theme/types";
import { cn } from "../../modules/theme/utils";

export interface TextButtonProps extends Omit<RippleProps, "children"> {
  label: string;
  filled?: boolean;
  icon?: SupportedIconName;
  textColor?: AppColor;
}

export function TextButton({
  label,
  filled = false,
  icon,
  textColor = "label",
  className,
  ...props
}: TextButtonProps) {
  const WrapperComponent = filled ? FilledRipple : Ripple;
  return (
    <WrapperComponent
      {...props}
      className={cn(
        "h-11 shrink grow flex-row items-center justify-center gap-2 rounded-full px-2",
        className,
      )}
    >
      {icon ? <Icon name={icon} /> : null}
      <Text numberOfLines={1} color={textColor} className="shrink">
        {label}
      </Text>
    </WrapperComponent>
  );
}
