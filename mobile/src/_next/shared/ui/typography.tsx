// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ParseKeys } from "i18next";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { TextProps as BaseTextProps } from "./_primitives/text";
import { Text as BaseText } from "./_primitives/text";
import { useColor, useTheme } from "../modules/theme";
import type { AppColor, FontSize } from "../modules/theme/types";
import { cn, getFont } from "../modules/theme/utils";

const TEXT_SIZE: Record<FontSize, `text-${FontSize}`> = {
  largeTitle: "text-largeTitle",
  title1: "text-title1",
  title2: "text-title2",
  body: "text-body",
  callout: "text-callout",
  footnote: "text-footnote",
  caption1: "text-caption1",
  caption2: "text-caption2",
};

export interface TextProps extends BaseTextProps {
  accent?: boolean;
  bold?: boolean;
  center?: boolean;
  color?: AppColor;
  size?: FontSize;
}

export function Text({
  accent = false,
  bold = false,
  center = false,
  color = "label",
  size = "body",
  className,
  style,
  ...props
}: TextProps) {
  const textColor = useColor(color);
  const font = useTheme().fonts[accent ? "accent" : "primary"];

  const fontStyles = useMemo(
    () =>
      ({
        fontFamily: getFont(font, { headline: accent, bold }),
        //? Setting a `fontWeight` on a custom font uses the bolded variant
        //? of the system font.
        fontWeight: bold && font === "System" ? "bold" : undefined,
      }) as const,
    [accent, bold, font],
  );

  return (
    <BaseText
      {...props}
      className={cn(
        "text-left",
        TEXT_SIZE[size],
        center && "text-center",
        className,
      )}
      style={[{ color: textColor }, fontStyles, style]}
    />
  );
}

export function TText({
  textKey,
  ...props
}: Omit<TextProps, "children"> & { textKey: ParseKeys }) {
  const { t } = useTranslation();
  return <Text {...props}>{t(textKey)}</Text>;
}
