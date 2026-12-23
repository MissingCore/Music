// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useMemo } from "react";
import type { ViewStyle } from "react-native";
import { View } from "react-native";

import type { SupportedIconName } from "./_primitives/icon";
import { Ripple } from "./_primitives/ripple";
import { Avatar } from "./avatar";
import { TransitionGradient } from "./gradient";
import { Text } from "./typography";
import { useTheme } from "../modules/theme";
import { cn } from "../modules/theme/utils";
import { withAlpha } from "../utils/color";

export interface ImageItemProps {
  artwork: string | null;
  label: string;
  supporting?: string;
  onPress: VoidFunction;
  fallback?: SupportedIconName;
  className?: string;
  style?: ViewStyle;
}

//#region Card
export interface ImageCardProps extends ImageItemProps {
  /** Alternative design where we fully round & inset the image slightly. */
  squircle?: boolean;
}

export function ImageCard(props: ImageCardProps) {
  const { secondaryBackground } = useTheme().colors;
  return (
    <Ripple
      onPress={props.onPress}
      color="secondaryBackground"
      style={[{ backgroundColor: secondaryBackground }, props.style]}
      className={cn(
        "aspect-square size-full overflow-hidden rounded-xl",
        props.squircle && "p-2",
        props.className,
      )}
    >
      <Avatar
        src={props.artwork}
        fallback={props.fallback ?? "glyph-music"}
        className={props.squircle ? "rounded-full" : undefined}
      />
      <TransitionGradient
        color={props.squircle ? secondaryBackground : "#000"}
        className="absolute inset-0"
      />
      <View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-2 min-h-8 items-center justify-center px-4"
      >
        <Text
          numberOfLines={props.supporting ? 1 : 2}
          center
          color={props.squircle ? undefined : "#FFF"}
        >
          {props.label}
        </Text>
        {props.supporting ? (
          <Text
            numberOfLines={1}
            center
            color={props.squircle ? "secondaryLabel" : withAlpha("#FFF", 0.75)}
            size="footnote"
          >
            {props.supporting}
          </Text>
        ) : null}
      </View>
    </Ripple>
  );
}
//#endregion

//#region List Item
export interface ImageListItemProps extends ImageItemProps {
  onLongPress?: VoidFunction;
  /** Rendered before `Leading`. */
  PreLeading?: React.JSX.Element;
  /** Defaults to rendering `Avatar` based off of provided `artwork`. */
  Leading?: React.JSX.Element;
  Trailing?: React.JSX.Element;
  /** Renders as `View` with press events ignored. */
  asView?: boolean;
}

export function ImageListItem({
  onPress,
  onLongPress,
  asView = false,
  ...props
}: ImageListItemProps) {
  const Wrapper = asView ? View : Ripple;
  const actions = useMemo(
    () => (asView ? {} : { onPress, onLongPress }),
    [onPress, onLongPress, asView],
  );
  return (
    <Wrapper
      collapsable={!asView}
      {...actions}
      style={props.style}
      className={cn("h-14 flex-row items-center rounded-lg", props.className)}
    >
      {props.PreLeading}
      {props.Leading ? (
        props.Leading
      ) : (
        <Avatar
          src={props.artwork}
          fallback={props.fallback ?? "glyph-music"}
          className="size-14 rounded-lg"
        />
      )}
      <View className="shrink grow justify-center px-2">
        <Text numberOfLines={1}>{props.label}</Text>
        {props.supporting ? (
          <Text numberOfLines={1} color="secondaryLabel" size="footnote">
            {props.supporting}
          </Text>
        ) : null}
      </View>
      {props.Trailing}
    </Wrapper>
  );
}
//#endregion
