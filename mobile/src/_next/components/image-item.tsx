// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { ViewStyle } from "react-native";
import { View } from "react-native";

import { cn } from "~/_next/shared/context/theme/utils";
import { TransitionGradient } from "./gradient";
import type { Placeholder } from "./media-image";
import { MediaImage } from "./media-image";
import { Ripple } from "./ripple";
import { Text } from "./typography";

export interface ImageItemProps {
  artwork: string | null;
  label: string;
  supporting?: string;
  onPress: VoidFunction;
  fallback?: Placeholder;
  className?: string;
  style?: ViewStyle;
}

//#region Card
export function ImageCard(props: ImageItemProps) {
  return (
    <Ripple
      onPress={props.onPress}
      style={props.style}
      className={cn(
        "aspect-square size-full overflow-hidden rounded-xl",
        props.className,
      )}
    >
      <MediaImage src={props.artwork} fallback={props.fallback ?? "music"} />
      <TransitionGradient color="#000" className="absolute inset-0" />
      <View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-2 min-h-8 items-center justify-center px-4"
      >
        <Text numberOfLines={props.supporting ? 1 : 2} center>
          {props.label}
        </Text>
        {props.supporting ? (
          <Text numberOfLines={1} center color="textMuted" size="sm">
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
  Leading?: React.JSX.Element;
  Trailing?: React.JSX.Element;
}

export function ImageListItem(props: ImageListItemProps) {
  return (
    <Ripple
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      style={props.style}
      className={cn("flex-row rounded-lg", props.className)}
    >
      {props.Leading ? (
        props.Leading
      ) : (
        <MediaImage
          src={props.artwork}
          fallback={props.fallback ?? "music"}
          className="size-14 rounded-lg"
        />
      )}
      <View className="shrink grow justify-center px-2">
        <Text numberOfLines={1}>{props.label}</Text>
        {props.supporting ? (
          <Text numberOfLines={1} color="textMuted" size="sm">
            {props.supporting}
          </Text>
        ) : null}
      </View>
      {props.Trailing}
    </Ripple>
  );
}
//#endregion
