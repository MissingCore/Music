// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View, useWindowDimensions } from "react-native";
import { useAnimatedScrollHandler } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PlaybackControls, Queue } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";

import { getImageUri } from "~/lib/file-system";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { MultiSelectMenu } from "~/_next/features/multi-select";
import { useMultiSelectStore } from "~/_next/features/multi-select/store";
import { useScrollContext } from "~/_next/shared/modules/scroll";
import { Scrollbar as RawScrollbar } from "~/_next/shared/modules/scroll/scrollbar";
import { useSearchStore } from "~/_next/shared/modules/search";
import { cn } from "~/_next/shared/modules/theme/utils";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { Image } from "~/_next/shared/ui/_primitives/image";
import type { LegendListProps } from "~/_next/shared/ui/_primitives/legend-list";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { BlurContainer } from "~/_next/shared/ui/blur-container";
import {
  BlurIconButton,
  IconButton,
} from "~/_next/shared/ui/button/icon-button";
import { TextButton } from "~/_next/shared/ui/button/text-button";
import { TransitionGradient } from "~/_next/shared/ui/gradient";
import { TextInput } from "~/_next/shared/ui/input";
import { Marquee } from "~/_next/shared/ui/marquee";
import { Menu } from "~/_next/shared/ui/overlay/menu";
import { Text } from "~/_next/shared/ui/typography";
import { Seconds } from "~/_next/shared/utils/date";
import { OnRTL } from "~/_next/shared/utils/i18n";

//#region Accessories
/**
 * "Accessories" for screens with adaptive layouts listing out lots of data.
 * Includes a scrollbar and optionally search (via nearest `<SearchProvider />`.).
 */
export function Accessories({ searchEnabled = false }) {
  return (
    <>
      <AppBar searchEnabled={searchEnabled} />
      <Scrollbar />
    </>
  );
}

//#region App Bar
/**
 * Top app bar built for adaptive layouts listing out lots of data.
 *
 * Optionally supports search via nearest `<SearchProvider />`.
 */
function AppBar({ searchEnabled }: { searchEnabled: boolean }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const isMultiSelectActive = useMultiSelectStore((s) => s.active);

  return (
    <View className="absolute inset-x-0 z-100 pt-safe">
      {isFocused && isMultiSelectActive ? (
        <MultiSelectMenu />
      ) : (
        <View className="h-14 w-full flex-row items-center gap-2 px-1">
          <BlurIconButton
            icon={OnRTL.decide("arrow-right", "arrow-left")}
            accessibilityLabel={t("form.back")}
            onPress={() => navigation.goBack()}
          />
          {searchEnabled ? <SearchBar /> : null}
        </View>
      )}
    </View>
  );
}

function SearchBar() {
  const { t } = useTranslation();
  const [searchEnabled, setSearchEnabled] = useState(false);
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);

  return (
    <View className="relative min-w-11 flex-1 items-end">
      <BlurContainer
        className={cn(
          "h-11 max-w-lg min-w-11",
          searchEnabled && "w-full pr-11",
        )}
      >
        {searchEnabled ? (
          <TextInput
            autoFocus
            placeholder={t("feat.search.extra.searchMedia")}
            //? Doesn't need to be controlled as it's only changed here.
            defaultValue={query}
            onChangeText={setQuery}
            className="size-full"
            style={{ textAlignVertical: "center" }}
          />
        ) : null}
      </BlurContainer>
      <IconButton
        icon={searchEnabled ? "close" : "search"}
        accessibilityLabel={t(
          searchEnabled ? "form.close" : "feat.search.title",
        )}
        onPress={() => {
          setSearchEnabled((prev) => !prev);
          if (searchEnabled) setQuery("");
        }}
        color="label"
        //? Absolute-positioned as layout animation would have it slide-in
        //? with the text input.
        className="absolute top-0 right-0"
      />
    </View>
  );
}
//#endregion

//#region Scroll
/** LegendList with built-in support for a scrollbar. */
export function ScrollableLegendList<TData>(
  props: Omit<
    LegendListProps<TData>,
    "ref" | "onContentSizeChange" | "onScroll"
  >,
) {
  const { scrollRef, scrollableHeight, scrollHandlers } = useScrollContext();
  const scrollListeners = useAnimatedScrollHandler(scrollHandlers);
  return (
    <LegendList
      {...props}
      ref={scrollRef}
      onContentSizeChange={(_, height) => scrollableHeight.set(height)}
      onScroll={scrollListeners}
    />
  );
}

/** Scrollbar built for non-home screens. */
function Scrollbar() {
  const { top } = useSafeAreaInsets();
  const bottomOffset = useBottomActionsOffset();
  return <RawScrollbar offset={{ top: top + 56, bottom: bottomOffset }} />;
}
//#endregion
//#endregion

//#region Header
/** Expressive header for content displayed on screen. */
export function Header(props: {
  title: string;
  artwork: string | null;
  Description: React.JSX.Element;
  Actions: React.JSX.Element;
}) {
  const dimensions = useWindowDimensions();
  return (
    <View
      style={{ height: Math.min(400, dimensions.height, dimensions.width) }}
      //? Extra `0.75` of negative margin needed due to how gap works with
      //? LegendList (it adds `gap/2` padding on each side when `numColumns > 1`).
      className="relative -mx-4.75 items-center justify-end overflow-hidden"
    >
      <Image
        source={getImageUri(props.artwork)}
        contentPosition="top"
        className="absolute inset-0"
      />
      <TransitionGradient
        easing
        className="absolute inset-x-0 bottom-0 h-3/5"
      />
      <View className="w-full p-4">
        <Marquee center>
          <Text bold size="largeTitle">
            {props.title}
          </Text>
        </Marquee>
        {props.Description}
        {props.Actions}
      </View>
    </View>
  );
}

/** Some statistics about the media being displayed. */
export function Metadata(props: { stats: string; duration: number }) {
  return (
    <Marquee center contentContainerClassName="flex-row items-center">
      <Text color="secondaryLabel">{props.stats}</Text>
      {/* Work around for RTL languages. */}
      <Text color="secondaryLabel">{" • "}</Text>
      <Icon name="time" color="secondaryLabel" size={20} />
      <Text color="secondaryLabel">{` ${Seconds.toReadableTime(props.duration, true)} `}</Text>
    </Marquee>
  );
}

//#region Actions
type ActionSlot = [React.JSX.Element] | [React.JSX.Element, React.JSX.Element];

/** Actions displayed in `MediaListLayout.Header`. */
export function ActionBar(props: {
  playable?: boolean;
  LeftActions?: ActionSlot;
  RightActions?: ActionSlot;
}) {
  const { t } = useTranslation();
  const source = usePlayFromSource();
  return (
    <View className="mt-4 w-full flex-row items-center justify-center gap-2">
      <View className="size-full max-w-26 shrink-0 flex-row items-center justify-end gap-2">
        {props.LeftActions}
      </View>
      <IconButton
        accessibilityLabel={t("term.play")}
        icon="play-filled"
        onPress={() => PlaybackControls.playFromList({ source })}
        disabled={!(props.playable ?? true)}
        iconColor="background"
        color="label"
        filled
        className="h-12 max-w-32 shrink grow disabled:opacity-50"
      />
      <View className="size-full max-w-26 shrink-0 flex-row items-center justify-start gap-2">
        {props.RightActions}
      </View>
    </View>
  );
}

/** Opens menu to select whether list should be played next or at the end of the current queue. */
export function AddToQueueAction(props: {
  name: string;
  trackIds: string[];
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <Menu
      visible={visible}
      anchor={
        <BlurIconButton
          icon="list-check"
          accessibilityLabel={t("feat.queue.extra.add")}
          onPress={() => setVisible((prev) => !prev)}
          disabled={props.disabled}
          size="lg"
        />
      }
      dismissHandling
      onDismiss={() => setVisible(false)}
    >
      <TextButton
        icon="list-start"
        label={t("feat.queue.extra.playNext")}
        onPress={() => {
          Queue.add({ id: props.trackIds, name: props.name });
          setVisible(false);
        }}
        color="label"
        className="w-full justify-start rounded-none"
      />
      <TextButton
        icon="list-end"
        label={t("feat.queue.extra.playLast")}
        onPress={() => {
          Queue.addToEnd({ id: props.trackIds, name: props.name });
          setVisible(false);
        }}
        color="label"
        className="w-full justify-start rounded-none"
      />
    </Menu>
  );
}

/** Pre-styled component for triggering an "edit" action. */
export function EditAction(props: { onPress: VoidFunction }) {
  const { t } = useTranslation();
  return (
    <BlurIconButton
      icon="pencil"
      accessibilityLabel={t("form.edit")}
      onPress={props.onPress}
      size="lg"
    />
  );
}
//#endregion
//#endregion

//#region Rendered Content
export function Label({ label }: { label: string }) {
  return (
    <Marquee wrapperClassName="py-1.5">
      <Text bold size="title1">
        {label}
      </Text>
    </Marquee>
  );
}
//#endregion
