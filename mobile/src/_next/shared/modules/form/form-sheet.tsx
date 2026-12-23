// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from "react";
import { View } from "react-native";
import type * as v from "valibot";

import type { FormProviderArguments } from ".";
import {
  FormProvider,
  useBackAction,
  useFormContext,
  useSubmitAction,
} from ".";

import { IconButton } from "../../ui/button/icon-button";
import { Marquee } from "../../ui/marquee";
import type { SheetRef } from "../../ui/overlay/sheet";
import { ScrollableSheet, Sheet } from "../../ui/overlay/sheet";
import { Text } from "../../ui/typography";

export function FormSheet<TSchema extends v.ObjectSchema<any, any>>({
  ref,
  label,
  children,
  custom,
  footer,
  ...props
}: Omit<FormProviderArguments<TSchema>, "handleGoBack" | "pausePrompt"> &
  Omit<RenderedSheetProps, "getFocusState">) {
  const [focused, setFocused] = useState(false);
  return (
    <FormProvider
      {...props}
      pausePrompt={!focused}
      handleGoBack={focused ? () => ref.current?.dismiss() : undefined}
    >
      <RenderedSheet
        ref={ref}
        label={label}
        getFocusState={setFocused}
        custom={custom}
        footer={footer}
      >
        {children}
      </RenderedSheet>
    </FormProvider>
  );
}

interface RenderedSheetProps {
  ref: SheetRef;
  label: string;
  getFocusState: (focused: boolean) => void;
  children: React.ReactNode;
  /**
   * Set to `true` if we want to have custom internals in the sheet such
   * as using a `SheetLegendList`.
   */
  custom?: boolean;
  footer?: React.JSX.Element;
}

function RenderedSheet(props: RenderedSheetProps) {
  const { reset } = useFormContext();
  const SheetContainer = props.custom ? Sheet : ScrollableSheet;
  return (
    <SheetContainer
      ref={props.ref}
      dismissible={false}
      getFocusState={props.getFocusState}
      header={<FormSheetHeader label={props.label} />}
      footer={props.footer}
      onCleanup={reset}
    >
      {props.children}
    </SheetContainer>
  );
}

function FormSheetHeader({ label }: { label: string }) {
  const backAction = useBackAction();
  const submitAction = useSubmitAction();
  return (
    <View className="flex-row items-center justify-between p-2 pb-0">
      <IconButton {...backAction} />
      <Marquee center>
        <Text bold>{label}</Text>
      </Marquee>
      <IconButton {...submitAction} />
    </View>
  );
}
