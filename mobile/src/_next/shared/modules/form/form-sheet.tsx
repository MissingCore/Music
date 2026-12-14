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
import { ScrollableSheet } from "../../ui/overlay/sheet";
import { Text } from "../../ui/typography";

export function FormSheet<TSchema extends v.ObjectSchema<any, any>>({
  ref,
  label,
  children,
  ...props
}: Omit<FormProviderArguments<TSchema>, "handleGoBack"> &
  Omit<RenderedSheetProps, "setVisibility">) {
  const [presented, setPresented] = useState(false);
  return (
    <FormProvider
      {...props}
      handleGoBack={presented ? () => ref.current?.dismiss() : undefined}
    >
      <RenderedSheet ref={ref} label={label} setVisibility={setPresented}>
        {children}
      </RenderedSheet>
    </FormProvider>
  );
}

interface RenderedSheetProps {
  ref: SheetRef;
  label: string;
  setVisibility: (visible: boolean) => void;
  children: React.ReactNode;
}

function RenderedSheet(props: RenderedSheetProps) {
  const { reset } = useFormContext();
  return (
    <ScrollableSheet
      ref={props.ref}
      dismissible={false}
      setVisibility={props.setVisibility}
      header={<FormSheetHeader label={props.label} />}
      onCleanup={reset}
    >
      {props.children}
    </ScrollableSheet>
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
