// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useRef } from "react";
import type { TextInputInstance, TextInputProps } from "react-native";
import { TextInput as RNTextInput } from "react-native";

import { useTheme } from "../modules/theme";
import { cn, getFont } from "../modules/theme/utils";
import { OnRTL } from "../utils/i18n";

export function useInputRef() {
  return useRef<TextInputInstance>(null);
}

export interface InputProps extends TextInputProps {
  ref?: React.Ref<TextInputInstance>;
}

/** Styled text input meeting the recommended touch target size. */
export function TextInput({ className, style, ...props }: InputProps) {
  const {
    colors: { label, placeholderText, separator },
    fonts: { primary },
  } = useTheme();

  return (
    <RNTextInput
      textAlign={OnRTL.decide("right", "left")}
      placeholderTextColor={placeholderText}
      // FIXME: For some random reason, inputs have a default vertical padding
      // in React Native 0.79. Might be related to:
      //  - https://github.com/facebook/react-native/pull/48523
      //  - https://github.com/facebook/react-native/issues/50692
      className={cn(
        "shrink px-3 py-2 text-body",
        { "opacity-25": props.editable === false },
        className,
      )}
      style={[
        {
          fontFamily: getFont(primary),
          borderColor: separator,
          color: label,
        },
        style,
      ]}
      {...props}
    />
  );
}
