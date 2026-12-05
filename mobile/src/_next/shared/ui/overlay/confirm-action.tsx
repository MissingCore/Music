// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { cloneElement, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { GestureResponderEvent } from "react-native";
import { View } from "react-native";

import { Dialog } from "./dialog";
import { TextButton } from "../button/text-button";
import { Text } from "../typography";

interface ConfirmActionProps {
  children: React.JSX.Element;
  prompt: [string] | [string, string];
  skipConfirmation?: boolean;
}

export function ConfirmAction(props: ConfirmActionProps) {
  const { t } = useTranslation();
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
          <TextButton
            label={t("form.cancel")}
            onPress={() => setVisible(false)}
            className="flex-1"
          />
          <TextButton
            label={t("form.confirm")}
            onPress={(e) => {
              onPress?.(e);
              setVisible(false);
            }}
            filled
            color="label"
            textColor="background"
            className="flex-1"
          />
        </View>
      </Dialog>
    </>
  );
}
