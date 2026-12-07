// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";
import Animated from "react-native-reanimated";

import { useInForeground } from "~/_next/shared/hooks/use-in-foreground";
import { useColor } from "~/_next/shared/modules/theme";

export function AnimatedBars({ size = 24, padding = 16, active = false }) {
  const dimension = size + padding * 2;
  const gapArea = size / 6;
  const barWidth = (size - gapArea) / 3;

  const sharedProps = { height: size, width: barWidth, active };

  return (
    <View
      style={{ height: dimension, width: dimension, padding, gap: gapArea / 2 }}
      className="flex-row items-end"
    >
      <AnimatedBar {...sharedProps} startingPercent={0.1} />
      <AnimatedBar {...sharedProps} startingPercent={0.5} />
      <AnimatedBar {...sharedProps} startingPercent={1} />
    </View>
  );
}

const DURATION = 500;

function AnimatedBar(props: {
  height: number;
  width: number;
  startingPercent: number;
  active: boolean;
}) {
  const backgroundColor = useColor("label");
  const inForeground = useInForeground();
  return (
    <Animated.View
      style={{
        width: props.width,
        animationName: {
          from: { height: 0 },
          to: { height: props.height },
        },
        animationDuration: DURATION,
        // A negative `animationDelay` causes the animation to start in the
        // position `animationDelay` into the animation.
        animationDelay: -props.startingPercent * DURATION,
        animationTimingFunction: "ease-in-out",
        animationDirection: "alternate",
        animationIterationCount: "infinite",
        animationPlayState: props.active && inForeground ? "running" : "paused",
        backgroundColor,
        borderRadius: Math.max(2, Math.floor(props.width / 4)),
      }}
    />
  );
}
