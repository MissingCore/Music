// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { cloneElement, useMemo, useState } from "react";
import type { GestureResponderEvent } from "react-native";
import { View } from "react-native";

import { Ripple } from "./_primitives/ripple";
import { Dialog } from "./dialog";
import { Text, TText } from "./typography";
import { useColor } from "../context/theme";

interface ConfirmActionProps {
  children: React.JSX.Element;
  prompt: [string] | [string, string];
  skipConfirmation?: boolean;
}

export function ConfirmAction(props: ConfirmActionProps) {
  const backgroundColor = useColor("label");
  const [visible, setVisible] = useState(false);

  const { Anchor, onPress } = useMemo(() => {
    const nodeProps = props.children.props;
    const [property, onPress]: [
      string,
      ((e: GestureResponderEvent) => void) | undefined,
    ] = nodeProps.onPress
      ? ["onPress", nodeProps.onPress]
      : ["onToggle", nodeProps.onToggle];

    return {
      Anchor: cloneElement(props.children, {
        [property]: (e: GestureResponderEvent) =>
          props.skipConfirmation ? onPress?.(e) : setVisible(true),
      }),
      onPress,
    };
  }, [props.children, props.skipConfirmation]);

  return (
    <>
      {Anchor}
      <Dialog visible={visible} onClose={() => setVisible(false)}>
        {props.prompt.map((msg) => (
          <Text key={msg} style={{ fontSize: 18 }}>
            {msg}
          </Text>
        ))}
        <View className="flex-row items-center gap-2">
          <Ripple
            onPress={() => setVisible(false)}
            className="flex-1 rounded-full p-3"
          >
            <TText textKey="form.cancel" center />
          </Ripple>
          <Ripple
            onPress={(e) => {
              onPress?.(e);
              setVisible(false);
            }}
            color="label"
            style={{ backgroundColor }}
            className="flex-1 rounded-full p-3"
          >
            <TText textKey="form.confirm" center color="background" />
          </Ripple>
        </View>
      </Dialog>
    </>
  );
}
