// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { useFormContext } from ".";

import { Config } from "../../config";

import { useTheme } from "../theme";
import { cn } from "../theme/utils";
import { FlatList } from "../../ui/_primitives/flat-list";
import { Icon } from "../../ui/_primitives/icon";
import { Ripple } from "../../ui/_primitives/ripple";
import { Avatar } from "../../ui/avatar";
import { IconButton } from "../../ui/button/icon-button";
import { TextInput } from "../../ui/input";
import { Marquee } from "../../ui/marquee";
import { SwitchInput } from "../../ui/switch";
import { Text } from "../../ui/typography";
import type { KeysOfValue } from "../../utils/types";

//#region Label
export function InputLabel(props: {
  label: string;
  Trailing?: React.JSX.Element;
  className?: string;
}) {
  return (
    <View
      className={cn(
        "mb-2 flex-row items-center justify-between gap-4",
        props.className,
      )}
    >
      <Text bold size="callout">
        {props.label}
      </Text>
      {props.Trailing}
    </View>
  );
}
//#endregion

export function createTypedFormInputs<TData extends Record<string, any>>() {
  interface FormInputProps<TResult> {
    label: string;
    //? The `& string` is to strip the `number | symbol` from the type.
    field: KeysOfValue<TData, TResult> & string;
    /** Applies "disabled" styling on supported inputs. Defaults to `true`. */
    enabled?: boolean;
  }

  /** Helper to simplify getting the outputs. */
  function useFormProperties<TResult>(field: string) {
    const { data, setField, isSubmitting } = useFormContext<TData>();
    return {
      value: data[field] as TResult,
      setField: (cb: (prevValue: TResult) => TResult) =>
        setField((prev) => ({ ...prev, [field]: cb(prev[field]) })),
      isSubmitting,
    };
  }

  const baseInputStyles = "h-12 w-full rounded-lg border";

  //#region Text
  function TextFormInput({
    label,
    field,
    enabled = true,
  }: FormInputProps<string>) {
    const { separator: borderColor } = useTheme().colors;
    const { value, setField, isSubmitting } = useFormProperties<string>(field);
    return (
      <View className="w-full shrink">
        <InputLabel label={label} />
        <TextInput
          editable={enabled && !isSubmitting}
          value={value}
          onChangeText={(text) => setField(() => text)}
          className={cn(baseInputStyles, !enabled && "opacity-75")}
          style={{ borderColor, textAlignVertical: "center" }}
        />
      </View>
    );
  }
  //#endregion

  //#region Numeric
  function Numeric({ label, field }: FormInputProps<number | null>) {
    const { separator: borderColor } = useTheme().colors;
    const { value, setField, isSubmitting } = useFormProperties<number | null>(
      field,
    );
    return (
      <View className="w-full shrink">
        <InputLabel label={label} />
        <TextInput
          inputMode="numeric"
          editable={!isSubmitting}
          value={value !== null ? String(value) : ""}
          onChangeText={(text) =>
            setField((prevVal) => {
              const asRealNum = text.trim() === "" ? null : +text;
              return Number.isNaN(asRealNum) ? prevVal : asRealNum;
            })
          }
          className={baseInputStyles}
          style={{ borderColor, textAlignVertical: "center" }}
        />
      </View>
    );
  }
  //#endregion

  //#region Array
  function Array({ label, field }: FormInputProps<string[]>) {
    const { t } = useTranslation();
    const { separator: borderColor } = useTheme().colors;
    const { value, setField, isSubmitting } =
      useFormProperties<string[]>(field);
    return (
      <View className="w-full shrink">
        <InputLabel
          label={label}
          Trailing={
            <IconButton
              icon="plus"
              aria-label={t("template.entryAdd", { name: label })}
              onPress={() => setField((prevValue) => [...prevValue, ""])}
              disabled={isSubmitting}
            />
          }
        />
        <FlatList
          data={value}
          keyExtractor={(_, index) => `${index}`}
          renderItem={({ item, index: row }) => (
            <View className="flex-row items-center gap-1">
              <IconButton
                icon="x"
                aria-label={t("template.entryRemove", { name: item })}
                onPress={() =>
                  setField((prevValue) =>
                    prevValue.filter((_, idx) => idx !== row),
                  )
                }
                disabled={isSubmitting}
              />
              <TextInput
                editable={!isSubmitting}
                value={item}
                onChangeText={(text) =>
                  setField((prevVal) =>
                    prevVal.map((val, idx) => (idx === row ? text : val)),
                  )
                }
                className={baseInputStyles}
                style={{ borderColor, textAlignVertical: "center" }}
              />
            </View>
          )}
          scrollEnabled={false}
          contentContainerClassName="gap-1.5"
        />
      </View>
    );
  }
  //#endregion

  //#region Image
  function Image() {
    const { t } = useTranslation();
    const { separator: borderColor } = useTheme().colors;
    const [pending, setPending] = useState(false);
    const { data } = useFormContext<TData>();
    const { value, setField, isSubmitting } =
      useFormProperties<string>("artwork");

    const changeImage = useCallback(async () => {
      if (data?.artwork === undefined) {
        console.warn(
          "Image Input not supported due to missing `artwork` field.",
        );
        return;
      }
      setPending(true);
      try {
        const image = await Config.pickImage();
        if (image) setField(() => image);
      } catch {}
      setPending(false);
    }, [data?.artwork, setField]);

    const resetImage = useCallback(() => {
      if (data?.initArtwork === undefined) {
        console.warn(
          "Image Input reset functionality not supported due to missing `initArtwork` field.",
        );
        return;
      }
      setField(() => data.initArtwork);
    }, [data?.initArtwork, setField]);

    const canResetField = data?.initArtwork !== value;

    return (
      <Ripple
        aria-label={t("feat.artwork.extra.change")}
        onPress={changeImage}
        disabled={pending || isSubmitting}
        style={{ borderColor }}
        className="relative size-28 rounded-xl border disabled:opacity-25"
      >
        <Avatar src={value} />
        <Icon
          name="pencil"
          color="#FFF"
          size={32}
          className="absolute inset-0 items-center justify-center bg-black/15"
        />
        {canResetField ? (
          <IconButton
            icon="minus"
            aria-label={t("form.reset")}
            onPress={resetImage}
            disabled={pending || isSubmitting}
            iconColor="#FFF"
            className="absolute top-1 right-1 size-10 bg-black/25"
          />
        ) : null}
      </Ripple>
    );
  }
  //#endregion

  //#region Switch
  function Switch({ label, field }: FormInputProps<boolean>) {
    const { value, setField, isSubmitting } = useFormProperties<boolean>(field);
    return (
      <View className="min-h-11 flex-row items-center justify-between gap-2">
        <Marquee>
          <InputLabel label={label} className="mb-0" />
        </Marquee>
        <SwitchInput
          aria-label={label}
          enabled={value}
          onPress={() => setField((prevValue) => !prevValue)}
          disabled={isSubmitting}
        />
      </View>
    );
  }
  //#endregion

  return { Text: TextFormInput, Numeric, Array, Image, Switch };
}
