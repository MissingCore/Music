// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from "react";
import { View } from "react-native";
import type * as v from "valibot";

import type { FormProviderArguments } from ".";
import { FormProvider, useBackAction, useSubmitAction } from ".";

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
}: {
  ref: SheetRef;
  label: string;
  children: React.ReactNode;
} & Omit<FormProviderArguments<TSchema>, "handleGoBack">) {
  const [presented, setPresented] = useState(false);
  return (
    <FormProvider
      {...props}
      handleGoBack={presented ? () => ref.current?.dismiss() : undefined}
    >
      <ScrollableSheet
        ref={ref}
        dismissible={false}
        setVisibility={setPresented}
        header={<FormSheetHeader label={label} />}
      >
        {children}
      </ScrollableSheet>
    </FormProvider>
  );
}

function FormSheetHeader({ label }: { label: string }) {
  const backAction = useBackAction();
  const submitAction = useSubmitAction();
  return (
    <View className="flex-row items-center justify-between p-2 pb-0">
      <IconButton {...backAction} className="disabled:opacity-25" />
      <Marquee center>
        <Text bold>{label}</Text>
      </Marquee>
      <IconButton {...submitAction} className="disabled:opacity-25" />
    </View>
  );
}
