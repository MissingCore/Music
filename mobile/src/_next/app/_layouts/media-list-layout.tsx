// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { View, useWindowDimensions } from "react-native";
import { useAnimatedScrollHandler } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePlaybackStore } from "~/stores/Playback/store";
import {
  PlaybackControls,
  PlaybackSettings,
  Queue,
} from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";

import { getImageUri } from "~/lib/file-system";
import { mutateGuard } from "~/lib/react-query";
import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import type { MediaItem } from "~/_next/data/types";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { arePlayFromSourceEqual } from "~/_next/features/media/modules/play-from/utils";
import { MultiSelectMenu } from "~/_next/features/multi-select";
import { useMultiSelectStore } from "~/_next/features/multi-select/store";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { useScrollContext } from "~/_next/shared/modules/scroll";
import { Scrollbar as RawScrollbar } from "~/_next/shared/modules/scroll/scrollbar";
import { useSearchStore } from "~/_next/shared/modules/search";
import { cn } from "~/_next/shared/modules/theme/utils";
import { EdgeFadeView } from "~/_next/shared/ui/_primitives/edge-fade-view";
import { EmptyItem } from "~/_next/shared/ui/_primitives/empty";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { Image } from "~/_next/shared/ui/_primitives/image";
import type { LegendListProps } from "~/_next/shared/ui/_primitives/legend-list";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { Ripple } from "~/_next/shared/ui/_primitives/ripple";
import { ScrollView } from "~/_next/shared/ui/_primitives/scroll-view";
import { BlurContainer } from "~/_next/shared/ui/blur-container";
import { ChipButton } from "~/_next/shared/ui/button/chip-button";
import {
  BlurIconButton,
  IconButton,
} from "~/_next/shared/ui/button/icon-button";
import { TextButton } from "~/_next/shared/ui/button/text-button";
import { Divider } from "~/_next/shared/ui/divider";
import { ImageCard } from "~/_next/shared/ui/image-item";
import { TextInput } from "~/_next/shared/ui/input";
import { Marquee } from "~/_next/shared/ui/marquee";
import { Menu } from "~/_next/shared/ui/overlay/menu";
import { Text } from "~/_next/shared/ui/typography";
import { Seconds } from "~/_next/shared/utils/date";
import { OnRTL } from "~/_next/shared/utils/i18n";
import { isString } from "~/_next/shared/utils/validation";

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
            aria-label={t("form.back")}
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
        icon={searchEnabled ? "x" : "search"}
        aria-label={t(searchEnabled ? "form.close" : "feat.search.title")}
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
  // Metadata section
  stats: string;
  duration: number;
  // Action section
  playable: boolean;
  Actions?: React.JSX.Element[];
}) {
  const dimensions = useWindowDimensions();
  const imageHeight = Math.min(400, dimensions.height, dimensions.width);
  return (
    <View>
      <View
        style={{ height: imageHeight }}
        //? Extra `0.75` of negative margin needed due to how gap works with
        //? LegendList (it adds `gap/2` padding on each side when `numColumns > 1`).
        className="relative -mx-4.75 justify-end px-4"
      >
        <EdgeFadeView bottom={imageHeight / 3} className="absolute inset-0">
          <Image source={getImageUri(props.artwork)} className="size-full" />
        </EdgeFadeView>
        <View className="-mx-4">
          <EdgeFadeView start={16} end={16}>
            <Marquee contentContainerClassName="px-4">
              <Text bold size="largeTitle">
                {props.title}
              </Text>
            </Marquee>
          </EdgeFadeView>
          <EdgeFadeView start={16} end={16}>
            <Marquee contentContainerClassName="flex-row items-center px-4">
              <Text color="secondaryLabel">{props.stats}</Text>
              {/* Work around for RTL languages. */}
              <Text color="secondaryLabel">{" • "}</Text>
              <Icon name="clock" color="secondaryLabel" size={20} />
              <Text color="secondaryLabel">{` ${Seconds.toReadableTime(props.duration, true)} `}</Text>
            </Marquee>
          </EdgeFadeView>
        </View>
      </View>
      <View className="-mx-4.75 flex-row py-6 pl-4">
        <PlayMediaListButton playable={props.playable} />
        <EdgeFadeView start={24} end={16} className="-ml-4 shrink">
          <ScrollView
            horizontal
            contentContainerClassName="items-center gap-2 pr-4 pl-6"
          >
            {props.Actions}
          </ScrollView>
        </EdgeFadeView>
      </View>
    </View>
  );
}

/** Play/pause button linked to whether the current list is being played. */
function PlayMediaListButton({ playable = true }) {
  const { t } = useTranslation();
  const source = usePlayFromSource();
  const showPause = usePlaybackStore(
    (s) => s.isPlaying && arePlayFromSourceEqual(s.playingFrom, source),
  );
  return (
    <IconButton
      aria-label={t(`term.${showPause ? "pause" : "play"}`)}
      icon={`player-${showPause ? "pause" : "play"}-filled`}
      onPress={() =>
        showPause
          ? PlaybackControls.pause()
          : PlaybackControls.playFromList({ source })
      }
      disabled={!playable}
      iconColor="background"
      color="label"
      filled
      className="z-10 h-12 w-32"
    />
  );
}

//#region Pre-Built Actions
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
          icon="list"
          aria-label={t("feat.queue.extra.add")}
          onPress={() => setVisible((prev) => !prev)}
          disabled={props.trackIds.length === 0 || props.disabled}
          size="lg"
        />
      }
      dismissHandling
      onDismiss={() => setVisible(false)}
    >
      <TextButton
        icon="arrow-bar-to-up"
        label={t("feat.queue.extra.playNext")}
        onPress={() => {
          Queue.add({ id: props.trackIds, name: props.name });
          setVisible(false);
        }}
        color="label"
        className="w-full justify-start rounded-none"
      />
      <TextButton
        icon="arrow-bar-to-down"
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
      aria-label={t("form.edit")}
      onPress={props.onPress}
      size="lg"
    />
  );
}

/** Base for "Favorite" action on screen. */
export function FavoriteAction(props: {
  id: string;
  type: "album" | "playlist";
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q[props.type].isFavorite(props.id),
    queryFn: () => LocalMediaAdapter[props.type].isFavorite(props.id),
  });
  const toggleFavoriteStatus = useMutation({
    mutationFn: (currStatus: boolean) =>
      LocalMediaAdapter[props.type].update(props.id, {
        isFavorite: !currStatus,
      }) as Promise<void>,
    onSuccess: () => {
      //! FIXME: Query invalidation is currently "incomplete".
      queryClient.invalidateQueries({
        queryKey: q[props.type].isFavorite(props.id),
      });
    },
  });

  const status = favoriteStatus ?? false;
  const isFav = toggleFavoriteStatus.isPending ? !status : status;

  return (
    <BlurIconButton
      icon={isFav ? "star-filled" : "star"}
      aria-label={t(`term.${isFav ? "unF" : "f"}avorite`)}
      onPress={() => mutateGuard(toggleFavoriteStatus, isFav)}
      size="lg"
    />
  );
}

/** Pre-styled component for toggling the "shuffle" playback preference. */
export function ShuffleAction() {
  const { t } = useTranslation();
  const isActive = usePlaybackStore((s) => s.shuffle);
  return (
    <BlurIconButton
      icon={isActive ? "switch-3" : "arrows-right"}
      aria-label={t("term.shuffle")}
      onPress={() => PlaybackSettings.toggleShuffle()}
      size="lg"
    />
  );
}
//#endregion
//#endregion

//#region Mixed List
type LinkLabel = { label: string; onPress: VoidFunction; enabled: boolean };

export type MixedListData<
  TTrack extends MediaItem.DisplayTrack = MediaItem.DisplayTrack,
> =
  | { type: "label"; key: string; data: string | LinkLabel }
  | { type: "divider"; key?: never; data?: never }
  | { type: "empty"; key: string; data?: never }
  | { type: "album"; key: string; data: MediaItem.DisplayAlbum }
  | { type: "artist"; key: string; data: MediaItem.SchemaBase }
  | { type: "track"; key: string; data: TTrack }
  | { type: "genre"; key?: never; data: string[] };

export function useMixedListColumns() {
  const albumColCnt = useLayoutColumn("grid").count;
  const trackColCnt = useLayoutColumn("list").count;
  return useMemo(
    () => ({ albumColCnt, trackColCnt }),
    [albumColCnt, trackColCnt],
  );
}

interface MixedListProps<TTrack extends MediaItem.DisplayTrack> extends Pick<
  LegendListProps<MixedListData<TTrack>>,
  "data" | "ListHeaderComponent"
> {
  renderTrack?: (item: TTrack) => React.JSX.Element;
}

/** List that handles rendering labels, tracks, albums, artists, and genres. */
export function MixedList<TTrack extends MediaItem.DisplayTrack>({
  data,
  ListHeaderComponent,
  renderTrack,
}: MixedListProps<TTrack>) {
  const navigation = useNavigation();
  const source = usePlayFromSource();
  const bottomOffset = useBottomActionsOffset();
  const { albumColCnt, trackColCnt } = useMixedListColumns();
  const totalColumns = albumColCnt * trackColCnt;

  return (
    <ScrollableLegendList
      numColumns={totalColumns}
      data={data}
      keyExtractor={(item) => `${item.type}-${item.key}`}
      renderItem={({ item: { type, data } }) => {
        if (type === "label") {
          if (isString(data)) return <Label label={data} />;
          return (
            <Ripple
              onPress={data.onPress}
              disabled={!data.enabled}
              className="-mx-4 flex-row items-center px-4 py-1.5"
            >
              <Marquee>
                <Text bold size="title1">
                  {data.label}
                </Text>
              </Marquee>
              {data.enabled ? (
                <Icon
                  name={`chevron-${OnRTL.decide("left", "right")}`}
                  size={32}
                />
              ) : null}
            </Ripple>
          );
        } else if (type === "divider") {
          return <Divider className="mt-4" />;
        } else if (type === "empty") {
          return <EmptyItem.Component />;
        } else if (type === "album") {
          return (
            <ImageCard
              label={data.name}
              supporting={data.year}
              artwork={data.artwork}
              onPress={() =>
                navigation.navigate("Album", { id: data.id }, { pop: true })
              }
            />
          );
        } else if (type === "artist") {
          return (
            <ImageCard
              label={data.name}
              artwork={data.artwork}
              onPress={() =>
                navigation.navigate("Artist", { id: data.id }, { pop: true })
              }
              fallback="glyph-face"
              squircle
            />
          );
        } else if (type === "track") {
          if (renderTrack) return renderTrack(data);
          return (
            <TrackItem
              id={data.id}
              label={data.name}
              supporting={data.album ?? "—"}
              artwork={data.artwork}
              onPress={() =>
                PlaybackControls.playFromList({ source, trackId: data.id })
              }
            />
          );
        } else if (type === "genre") {
          return (
            <View className="mt-4 flex-row flex-wrap gap-1.5">
              {data.map((genre) => (
                <ChipButton
                  key={genre}
                  label={genre}
                  onPress={() =>
                    navigation.navigate("Genre", { id: genre }, { pop: true })
                  }
                />
              ))}
            </View>
          );
        }
        throw new Error(`Received invalid data type: "${type}"`);
      }}
      getItemType={(item) =>
        item.type === "label" && !isString(item.data) ? "label-link" : item.type
      }
      overrideItemLayout={(layout, { type }) => {
        if (type === "album" || type === "artist") {
          layout.span = trackColCnt;
        } else if (type === "track" || type === "empty") {
          layout.span = albumColCnt;
        } else {
          layout.span = totalColumns;
        }
      }}
      ListHeaderComponent={ListHeaderComponent}
      contentContainerClassName="gap-1.5 px-4"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
}
//#endregion

//#region Internal
function Label({ label }: { label: string }) {
  return (
    <Marquee wrapperClassName="py-1.5">
      <Text bold size="title1">
        {label}
      </Text>
    </Marquee>
  );
}
//#endregion
