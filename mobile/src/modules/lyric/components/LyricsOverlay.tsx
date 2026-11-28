// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  memo,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { usePolledProgress } from "react-native-audio-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShallow } from "zustand/react/shallow";

import { getTrack } from "~/data/track/api";
import { useTrackLyrics } from "~/data/track/queries";
import { playbackStore } from "~/stores/Playback/store";
import { PlaybackControls } from "~/stores/Playback/actions";
import { useDelayedReady } from "~/hooks/useDelayedReady";
import { useLyricStore } from "../core/store";
import { selectLyricProvider, toggleLyricStoreKey } from "../core/actions";
import { fetchLyricFromProvider } from "../core/data";

import { cn } from "~/lib/style";
import { bgWait } from "~/utils/promise";
import type { FlatListProps, FlatListRef } from "~/components/Base/List";
import { FlatList, RNGHFlatList, useFlatListRef } from "~/components/Base/List";
import { Pressable } from "~/components/Base/Pressable";
import { ExtendedTButton } from "~/components/Form/Button";
import { IconButton } from "~/components/Form/Button/Icon";
import { RadioField } from "~/components/Form/Radio";
import { TopDownGradient } from "~/components/Gradient";
import { DetachedSheet } from "~/components/Sheet";
import { useEnableSheetScroll } from "~/components/Sheet/useEnableSheetScroll";
import type { TrueSheetRef } from "~/components/Sheet/useSheetRef";
import { useSheetRef } from "~/components/Sheet/useSheetRef";
import { Em, StyledText, TEm } from "~/components/Typography/StyledText";
import { useIsAtmosphereActive } from "~/modules/customization/atmosphere/store";
import { useTheme } from "~/modules/customization/theme/hooks";
import { autoDiscoverLyrics } from "../helpers/autoDiscoverLyrics";
import { parseLyrics } from "../helpers/parser";
import type { SynchronizedLine } from "../helpers/parser/utils";

const SCROLL_OFFSET = 64;
const LINE_GAP = 16;

const LyricOffsetContext = createContext({ offset: 0, extraTop: 0 });

export function LyricsOverlay(props: { size: number; trackId: string }) {
  const { top } = useSafeAreaInsets();
  const { scheme } = useTheme();
  const hideBackground = useIsAtmosphereActive();

  // Estimated offset to get overlay to go behind the `TopAppBar`.
  const scrollGradientHeight = top + SCROLL_OFFSET;

  return (
    <LyricOffsetContext
      value={{ offset: props.size / 2, extraTop: scrollGradientHeight }}
    >
      <View
        style={{ top: -top, bottom: 0 }}
        className={cn(
          "absolute w-full items-center justify-center overflow-hidden",
          !hideBackground
            ? cn("bg-surface/85", { "bg-surface/60": scheme === "dark" })
            : undefined,
        )}
      >
        <LyricsContent key={props.trackId} trackId={props.trackId} />

        {!hideBackground ? (
          <>
            <TopDownGradient
              height={scrollGradientHeight}
              startFrom={top}
              className="absolute top-0 left-0"
            />
            <TopDownGradient
              height={scrollGradientHeight}
              className="absolute bottom-0 left-0 rotate-180"
            />
          </>
        ) : null}
      </View>
    </LyricOffsetContext>
  );
}

function LyricsContent({ trackId }: { trackId: string }) {
  const { offset, extraTop } = use(LyricOffsetContext);
  const selectedProvider = useLyricStore(
    useShallow((s) =>
      s.providers.find(({ id }) => id === s.selectedProviderId),
    ),
  );

  const cachedLyricsQuery = useTrackLyrics(trackId);
  const providerLyricsQuery = useQuery({
    queryKey: ["tracks", trackId, "lyrics", "provider", selectedProvider],
    queryFn: async ({ signal }) => {
      if (!selectedProvider)
        throw new Error("Selected lyric provider is unavailable.");
      const track = await getTrack(trackId);
      return fetchLyricFromProvider(track, selectedProvider, signal);
    },
    enabled: !!selectedProvider,
    retry: false,
  });

  const providerLyrics = providerLyricsQuery.data?.trim();
  const data = providerLyrics || cachedLyricsQuery.data?.lyricText || null;

  const formattedLyrics = useMemo(() => {
    if (!data) return;
    return parseLyrics(data);
  }, [data]);

  if (!data) {
    if (cachedLyricsQuery.isPending) return null;
    return <LyricsNotFound trackId={trackId} />;
  }

  return (
    <>
      {Array.isArray(formattedLyrics) ? (
        <SynchronizedLyrics parsedLines={formattedLyrics} />
      ) : (
        <RNGHFlatList
          data={formattedLyrics?.split("\n")}
          keyExtractor={(_, index) => `${index}`}
          renderItem={({ item }) => <Em className="text-xl">{item}</Em>}
          nestedScrollEnabled
          className="w-full"
          contentContainerStyle={{
            paddingTop: offset + extraTop,
            paddingBottom: offset,
            gap: LINE_GAP,
          }}
          contentContainerClassName="px-4"
        />
      )}
      <ExtraActions trackId={trackId} />
    </>
  );
}

function ExtraActions({ trackId }: { trackId?: string }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const expandLyrics = useLyricStore((s) => s.fullscreen);
  const showLyricsSourceSheet = useLyricStore((s) => s.providers.length > 0);
  const sourceSheetRef = useSheetRef();

  return (
    <>
      <View className="absolute right-4 bottom-0 z-100 flex-row gap-2">
        <IconButton
          icon={expandLyrics ? "fullscreen-exit" : "fullscreen"}
          accessibilityLabel={t(`term.${expandLyrics ? "minimize" : "expand"}`)}
          onPress={toggleLyricStoreKey("fullscreen")}
          size="xs"
        />
        {trackId ? (
          <IconButton
            icon="edit"
            accessibilityLabel={t("form.edit")}
            onPress={() => navigation.navigate("LyricForm", { trackId })}
            size="xs"
          />
        ) : null}
        {showLyricsSourceSheet ? (
          <IconButton
            icon="conversion-path"
            accessibilityLabel={t("feat.lyrics.extra.source")}
            onPress={() => sourceSheetRef.current?.present()}
            size="xs"
          />
        ) : null}
      </View>
      <LyricsSourceSheet ref={sourceSheetRef} />
    </>
  );
}

/** Needs to be rendered outside of the `View` due to press event issues. */
function LyricsSourceSheet(props: { ref: TrueSheetRef }) {
  const { t } = useTranslation();
  const providers = useLyricStore((s) => s.providers);
  const selectedProviderId = useLyricStore((s) => s.selectedProviderId);
  const sheetListHandlers = useEnableSheetScroll();

  const options: Array<{ id: string | null; name: string }> = [
    { id: null, name: t("feat.lyrics.extra.cached") },
    ...providers.map(({ id, name }) => ({ id, name })),
  ];

  if (providers.length === 0) return null;
  return (
    <DetachedSheet
      ref={props.ref}
      titleKey="feat.lyrics.extra.source"
      contentContainerClassName="pb-0"
    >
      <FlatList
        accessibilityRole="radiogroup"
        data={options}
        keyExtractor={({ id }) => id ?? "cached"}
        renderItem={({ item }) => (
          <RadioField
            selected={selectedProviderId === item.id}
            onSelect={() => {
              selectLyricProvider(item.id);
              props.ref.current?.dismiss();
            }}
          >
            <StyledText>{item.name}</StyledText>
          </RadioField>
        )}
        {...sheetListHandlers}
        contentContainerClassName="gap-2 pb-4"
      />
    </DetachedSheet>
  );
}

//#region Not Found
function LyricsNotFound({ trackId }: { trackId: string }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [checkingEmbeddedLyrics, setCheckingEmbeddedLyrics] = useState(true);
  const { extraTop } = use(LyricOffsetContext);

  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      await autoDiscoverLyrics(controller);
      await bgWait(250);
      setCheckingEmbeddedLyrics(false);
    })();

    return () => controller.abort();
  }, []);

  return (
    <>
      <View
        style={{ paddingTop: extraTop }}
        className="my-auto items-center gap-6 pb-4"
      >
        <TEm textKey="err.msg.noLyrics" className="text-xl" />
        <ExtendedTButton
          // @ts-expect-error - Will display text if key doesn't exist.
          textKey={t("template.entryManage", { name: t("feat.lyrics.title") })}
          onPress={() => navigation.navigate("LyricForm", { trackId })}
          disabled={checkingEmbeddedLyrics}
          className="min-h-auto w-full max-w-48"
          textClassName="text-xs"
        />
      </View>
      <ExtraActions />
    </>
  );
}
//#endregion

//#region Synchronized Lyrics
function useLyricLineIndex(lyrics: SynchronizedLine[], currentTime: number) {
  const [lineIndex, setLineIndex] = useState(-1);

  useEffect(() => {
    if (currentTime <= 0) return setLineIndex(-1);
    let i = 0;
    for (; i < lyrics.length; i++) {
      const { timeMS } = lyrics[i]!;
      if (currentTime * 1000 < timeMS) break;
    }
    setLineIndex(i - 1);
  }, [lyrics, currentTime]);

  return lineIndex;
}

function SynchronizedLyrics({
  parsedLines,
}: {
  parsedLines: SynchronizedLine[];
}) {
  // Use `usePolledProgress` as `Event.PlaybackProgressUpdated` fires once a second.
  const { position } = usePolledProgress(50, false);
  const listRef = useFlatListRef();

  const currLineIndex = useLyricLineIndex(parsedLines, position);
  const prevLineIndex = useRef(-1);
  const activeWordIndex =
    parsedLines[currLineIndex]?.words.findLastIndex(
      ({ timeMS }) => timeMS <= position * 1000,
    ) ?? -1;

  //#region Auto Scroll
  const [canEmitAutoScrollEvent, setCanEmitAutoScrollEvent] = useState(true);
  const canResumeTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const pauseAutoScroll = useCallback(() => {
    if (canResumeTimerRef.current) clearTimeout(canResumeTimerRef.current);
    setCanEmitAutoScrollEvent(false);
  }, []);

  const resumeAutoScroll = useCallback(() => {
    if (canResumeTimerRef.current) clearTimeout(canResumeTimerRef.current);
    canResumeTimerRef.current = setTimeout(() => {
      if (playbackStore.getState().isPlaying) prevLineIndex.current = -2;
      setCanEmitAutoScrollEvent(true);
    }, 2000);
  }, []);

  //? `scrollToIndex` won't work on mount, so delay the scroll.
  const shouldBeMounted = useDelayedReady();
  if (
    shouldBeMounted &&
    prevLineIndex.current !== currLineIndex &&
    canEmitAutoScrollEvent
  ) {
    prevLineIndex.current = currLineIndex;
    if (currLineIndex === -1) {
      listRef.current?.scrollToOffset({ offset: 0 });
    } else {
      listRef.current?.scrollToIndex({
        index: currLineIndex,
        viewOffset: (SCROLL_OFFSET + LINE_GAP) / 2,
        viewPosition: 0.5,
      });
    }
  }
  //#endregion

  // Pre-format the rendered content so that we don't recalculate this
  // on every render.
  const cachedJoinedLines: FormattedSynchronizedLine[] = useMemo(
    () =>
      parsedLines.map(({ timeMS, words }) => ({
        timeMS,
        line: words.map(({ word }) => word).join(""),
      })),
    [parsedLines],
  );

  const renderedLines = useMemo(() => {
    const activeLine = parsedLines[currLineIndex];
    if (currLineIndex === -1 || activeLine === undefined)
      return cachedJoinedLines;

    const { timeMS, words } = activeLine;
    const formattedLine: [string, string] = ["", ""];
    words.forEach(({ word }, index) => {
      const hasSeen = activeWordIndex === -1 || index <= activeWordIndex;
      formattedLine[hasSeen ? 0 : 1] += word;
    });

    const copiedJoinLines = [...cachedJoinedLines];
    copiedJoinLines[currLineIndex] = { timeMS, line: formattedLine };
    return copiedJoinLines;
  }, [parsedLines, cachedJoinedLines, currLineIndex, activeWordIndex]);

  return (
    <MemoLyricList
      ref={listRef}
      data={renderedLines}
      //? Force all items to render, allowing `scrollToIndex` to work.
      initialNumToRender={renderedLines.length}
      onTouchStart={pauseAutoScroll}
      onTouchEnd={resumeAutoScroll} //? Resume auto-scroll if we just tap.
      onScrollEndDrag={resumeAutoScroll}
    />
  );
}

//#region Memoized Lyric List
type FormattedSynchronizedLine = {
  timeMS: number;
  line: string | [string, string];
};

const MemoLyricList = memo(
  function MemoLyricList(
    props: Omit<FlatListProps<FormattedSynchronizedLine>, "renderItem"> & {
      ref: FlatListRef<FormattedSynchronizedLine>;
    },
  ) {
    const { offset, extraTop } = use(LyricOffsetContext);
    return (
      <RNGHFlatList
        {...props}
        keyExtractor={(_, index) => `${index}`}
        renderItem={({ item: { timeMS, line } }) => {
          if (typeof line === "string") {
            return (
              <Pressable onPress={() => PlaybackControls.seekTo(timeMS / 1000)}>
                <Em className="text-xl text-onSurfaceVariant/50">{line}</Em>
              </Pressable>
            );
          } else {
            return (
              <Em className="text-xl">
                {line[0]}
                {line[1].length > 0 && (
                  <Text className="text-onSurfaceVariant/50">{line[1]}</Text>
                )}
              </Em>
            );
          }
        }}
        nestedScrollEnabled
        // Suppresses error when `scrollToIndex` fails.
        onScrollToIndexFailed={() => {}}
        className="w-full"
        contentContainerStyle={{
          paddingTop: offset + extraTop,
          paddingBottom: offset,
          gap: LINE_GAP,
        }}
        contentContainerClassName="px-4"
      />
    );
  },
  // We should only re-render the list when `data` changes.
  (prevProps, nextProps) =>
    JSON.stringify(prevProps.data) === JSON.stringify(nextProps.data),
);
//#endregion
