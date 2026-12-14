// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import Animated, {
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";

import { Pressable } from "./_primitives/pressable";
import { useTheme } from "../modules/theme";
import { OnRTLWorklet } from "../utils/i18n";

interface SwitchProps {
  enabled: boolean;
  interactable?: boolean;
}

export function Switch({ enabled, interactable = false }: SwitchProps) {
  const { accent, tertiaryBackground } = useTheme().colors;

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(enabled ? OnRTLWorklet.decide(-14, 14) : 0, {
          duration: 150,
        }),
      },
    ],
  }));
  return (
    <Animated.View
      pointerEvents={!interactable ? "none" : undefined}
      style={{ backgroundColor: enabled ? accent : tertiaryBackground }}
      className="w-11.5 rounded-full p-0.5"
    >
      <Animated.View
        style={thumbStyle}
        className="size-7 rounded-full bg-white"
      />
    </Animated.View>
  );
}

interface SwitchInputProps {
  accessibilityLabel: string;
  enabled: boolean;
  onPress: VoidFunction;
  disabled?: boolean;
}

export function SwitchInput(props: SwitchInputProps) {
  return (
    <Pressable
      accessibilityLabel={props.accessibilityLabel}
      role="switch"
      aria-checked={props.enabled}
      aria-disabled={props.disabled}
      onPress={props.onPress}
      disabled={props.disabled}
      className="h-11 justify-center disabled:opacity-25"
    >
      <Switch enabled={props.enabled} interactable />
    </Pressable>
  );
}
