// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { RippleProps } from "../_primitives/ripple";
import { Ripple, FilledRipple } from "../_primitives/ripple";
import { Text } from "../typography";
import { useColor } from "../../modules/theme";
import type { AppColor } from "../../modules/theme/types";
import { cn } from "../../modules/theme/utils";
import { withAlpha } from "../../utils/color";

interface ChipButtonProps extends Omit<RippleProps, "children"> {
  label: string;
  filled?: boolean;
  textColor?: AppColor;
  Leading?: React.JSX.Element;
}

export function ChipButton({
  label,
  color = "label",
  textColor = "label",
  filled = false,
  Leading,
  className,
  style,
  ...props
}: ChipButtonProps) {
  const chipColor = useColor(color);
  const WrapperComponent = filled ? FilledRipple : Ripple;
  return (
    <WrapperComponent
      {...props}
      color={color}
      style={[{ borderColor: withAlpha(chipColor, 0.5) }, style]}
      className={cn(
        "min-h-8 flex-row items-center justify-center rounded-full",
        !filled && "border",
        className,
      )}
    >
      {Leading}
      <Text
        color={textColor}
        size="callout"
        className={cn("px-3 py-1.5", Boolean(Leading) && "pl-2")}
      >
        {label}
      </Text>
    </WrapperComponent>
  );
}
