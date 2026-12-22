// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { View } from "react-native";

import { FlatList } from "./_primitives/flat-list";
import { Icon } from "./_primitives/icon";
import { Ripple } from "./_primitives/ripple";
import { Marquee } from "./marquee";
import { Text } from "./typography";
import { useTheme } from "../modules/theme";
import type { AppColor } from "../modules/theme/types";
import { cn } from "../modules/theme/utils";
import { isString } from "../utils/validation";

//#region Selection List
type SelectionListProps<TData extends string> = {
  options: ReadonlyArray<SelectOption<TData>>;
  onSelect: (value: TData) => void;
  "aria-label"?: string;
} & (
  { type: "radio"; selected: TData } | { type: "checkbox"; selected: TData[] }
);

/** Renders a list of selectable items in a non-scrollable list. */
export function SelectionList<TData extends string>(
  props: SelectionListProps<TData>,
) {
  const { secondaryBackground } = useTheme().colors;
  return (
    <FlatList
      role={props.type === "checkbox" ? "group" : "radiogroup"}
      aria-label={props["aria-label"]}
      data={props.options}
      keyExtractor={({ value }) => value}
      renderItem={({ item }) => {
        const selected = isString(props.selected)
          ? props.selected === item.value
          : props.selected.includes(item.value);
        return (
          <SelectionOption
            type={props.type}
            {...item}
            selected={selected}
            onSelect={props.onSelect}
            surface="secondaryBackground"
          />
        );
      }}
      scrollEnabled={false}
      contentContainerStyle={{ backgroundColor: secondaryBackground }}
      contentContainerClassName="gap-1 rounded-lg p-1"
    />
  );
}
//#endregion

//#region Selection Option
type SelectOption<TData extends string> = { label: string; value: TData };

interface SelectionOptionProps<TData extends string>
  extends IndicatorProps, SelectOption<TData> {
  disabled?: boolean;
  onSelect: (value: TData) => void;
}

/** "Selection" component handling "Checkbox" & "Radio" styles. */
export function SelectionOption<TData extends string>({
  surface = "background",
  ...props
}: SelectionOptionProps<TData>) {
  return (
    <Ripple
      role={props.type}
      aria-checked={props.selected}
      aria-disabled={props.disabled}
      onPress={() => props.onSelect(props.value)}
      disabled={(props.type === "radio" && props.selected) || props.disabled}
      color={surface}
      className={cn(
        "min-h-12 flex-row items-center justify-between gap-2 rounded-md px-2",
        props.disabled && "disabled:opacity-25",
      )}
    >
      <Marquee>
        <Text>{props.label}</Text>
      </Marquee>
      <Indicator
        type={props.type}
        selected={props.selected}
        surface={surface}
      />
    </Ripple>
  );
}
//#endregion

//#region Indicator
interface IndicatorProps {
  type: "checkbox" | "radio";
  selected: boolean;
  surface?: AppColor;
}

function Indicator({ type, selected, surface }: IndicatorProps) {
  const { label } = useTheme().colors;
  return (
    <View
      style={{
        borderColor: label,
        backgroundColor: selected && type === "checkbox" ? label : undefined,
      }}
      className={cn(
        "size-5 items-center justify-center border",
        type === "checkbox" ? "rounded-xs" : "rounded-full",
        selected ? (type === "checkbox" ? "border-0" : "border-5") : undefined,
      )}
    >
      {selected && type === "checkbox" ? (
        <Icon name="check" size={20} color={surface} />
      ) : null}
    </View>
  );
}
//#endregion
