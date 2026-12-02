// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { LocalMediaAdapter } from "~/_next/adapters/local-media";
import type { MediaItem } from "~/_next/adapters/types";
import { q } from "~/_next/data/key-store";
import { Queue } from "~/stores/Playback/actions";
import { useTheme } from "~/_next/context/theme-context";

import { shareFile } from "~/lib/file-system";
import { clearAllQueries, mutateGuard } from "~/lib/react-query";
import { abbreviateBitRate, abbreviateSize } from "~/utils/number";
import { atom, useAtom } from "~/_next/utils/atom";
import { withAlpha } from "~/_next/utils/color";
import { Epoch, Seconds } from "~/_next/utils/date";
import { Pressable } from "~/_next/components/primitives/pressable";
import { ScrollView } from "~/_next/components/primitives/scroll-view";
import { TrackFavoriteButton } from "~/_next/components/button-favorite";
import { IconButton } from "~/_next/components/button-icon";
import { ConfirmAction } from "~/_next/components/confirm-action";
import { Divider } from "~/_next/components/divider";
import { TransitionGradient } from "~/_next/components/gradient";
import { Icon } from "~/_next/components/icon";
import { Marquee } from "~/_next/components/marquee";
import { MediaImage } from "~/_next/components/media-image";
import { Ripple } from "~/_next/components/ripple";
import type { SheetRef } from "~/_next/components/sheet";
import {
  ScrollableSheet,
  useSheetAction,
  useSheetRef,
} from "~/_next/components/sheet";
import { Text, TText } from "~/_next/components/typography";
import { PlaylistSheetBase } from "./playlist-base";

type TrackSheetData = MediaItem.Track | null;

const dataAtom = atom<TrackSheetData>(null);
export function setTrackSheetData(data: TrackSheetData) {
  dataAtom.set(data);
}

export function TrackSheet(props: { ref: SheetRef }) {
  const data = useAtom(dataAtom);
  const playlistSheetRef = useSheetRef();
  return (
    <>
      <ScrollableSheet
        ref={props.ref}
        header={<></>}
        contentContainerClassName="p-2"
      >
        {data ? (
          <>
            <Header data={data} />
            <ArtistsLink data={data} />
            <PrimaryActions
              data={data}
              presentPlaylistSheet={() => playlistSheetRef.current?.present()}
            />
            <Metadata data={data} />
            <QueueActions data={data} />
          </>
        ) : null}
      </ScrollableSheet>
      <TrackToPlaylistsSheet
        key={data?.id}
        ref={playlistSheetRef}
        trackId={data?.id ?? ""}
      />
    </>
  );
}

function TrackToPlaylistsSheet({
  ref,
  trackId,
}: {
  ref: SheetRef;
  trackId: string;
}) {
  const { data: inLists } = useQuery({
    queryKey: q.track.playlists(trackId),
    queryFn: () => LocalMediaAdapter.track.playlists(trackId),
    enabled: trackId !== "",
  });

  const onToggleInPlaylist = useCallback(
    async (playlistName: string) => {
      await LocalMediaAdapter.playlist.toggleTrack({ trackId, playlistName });
    },
    [trackId],
  );

  return (
    <PlaylistSheetBase
      ref={ref}
      initiallyInLists={inLists}
      onToggleInPlaylist={onToggleInPlaylist}
    />
  );
}

function Header({
  data: { id, name, artwork, album, uri },
}: {
  data: MediaItem.Track;
}) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const sheetAction = useSheetAction();
  return (
    <View className="relative overflow-hidden rounded-t-lg">
      <MediaImage src={artwork} contentFit="cover" className="h-40 w-full" />
      <TransitionGradient color="background" className="absolute inset-0" />
      <View className="absolute inset-x-0 bottom-0 flex-row items-center gap-2 p-2">
        <View className="shrink grow">
          <Marquee>
            <Text bold size="lg">
              {name}
            </Text>
          </Marquee>
          <Marquee>
            <Pressable
              onPress={sheetAction(() =>
                navigation.navigate("Album", { id: album?.id ?? "" }),
              )}
              disabled={!album}
            >
              <Text color="textMuted">{album?.name || "—"}</Text>
            </Pressable>
          </Marquee>
        </View>
        <View className="flex-row items-center">
          <TrackFavoriteButton id={id} />
          <IconButton
            icon="share"
            accessibilityLabel={t("term.share")}
            onPress={() => shareFile(uri)}
          />
        </View>
      </View>
    </View>
  );
}

function ArtistsLink({ data: { artists } }: { data: MediaItem.Track }) {
  const navigation = useNavigation();
  const { surface } = useTheme().colors;
  const sheetAction = useSheetAction();
  if (!artists) return null;
  return (
    <>
      {artists ? (
        <ScrollView
          horizontal
          className="-mx-2"
          contentContainerClassName="gap-2 px-2"
        >
          {artists.map(({ name, artwork }) => (
            <Ripple
              key={name}
              onPress={sheetAction(() =>
                navigation.navigate("Artist", { id: name }),
              )}
              color="surface"
              className="flex-row items-center rounded-full"
              style={{ backgroundColor: surface }}
            >
              <MediaImage
                src={artwork}
                className="m-0.5 mr-0 size-9 rounded-full"
              />
              <Text size="sm" className="px-2">
                {name}
              </Text>
            </Ripple>
          ))}
        </ScrollView>
      ) : null}
      <Divider />
    </>
  );
}

function PrimaryActions({
  data: { id, name, uri },
  presentPlaylistSheet,
}: {
  data: MediaItem.Track;
  presentPlaylistSheet: VoidFunction;
}) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { surfaceVariant } = useTheme().colors;
  const sheetAction = useSheetAction();
  const hideTrack = useMutation({
    mutationFn: () => LocalMediaAdapter.track.hide([{ id, name, uri }]),
    onSuccess: async () => {
      clearAllQueries();
      await Queue.removeIds([id]);
    },
  });

  return (
    <View className="flex-row gap-2">
      <Ripple
        onPress={sheetAction(presentPlaylistSheet)}
        color="surfaceVariant"
        className="h-12 shrink grow flex-row items-center justify-center gap-2 rounded-full px-2"
        style={{ backgroundColor: surfaceVariant }}
      >
        <Icon name="list-plus" />
        <TText
          textKey="feat.modalTrack.extra.addToPlaylist"
          numberOfLines={1}
        />
      </Ripple>
      <IconButton
        icon="pencil"
        accessibilityLabel={t("form.edit")}
        onPress={sheetAction(() => navigation.navigate("ModifyTrack", { id }))}
        color="surfaceVariant"
        size="lg"
        style={{ backgroundColor: withAlpha(surfaceVariant, 0.6) }}
      />
      <IconButton
        icon="message-square-quote"
        accessibilityLabel={t("feat.lyrics.title")}
        onPress={sheetAction(() =>
          navigation.navigate("LyricForm", { trackId: id }),
        )}
        color="surfaceVariant"
        size="lg"
        style={{ backgroundColor: withAlpha(surfaceVariant, 0.6) }}
      />
      <ConfirmAction prompt={[t("template.entryHide", { name })]}>
        <IconButton
          icon="delete"
          accessibilityLabel={t("template.entryHide", { name })}
          onPress={sheetAction(() => mutateGuard(hideTrack))}
          color="surfaceVariant"
          size="lg"
          style={{ backgroundColor: withAlpha(surfaceVariant, 0.6) }}
        />
      </ConfirmAction>
    </View>
  );
}

function QueueActions({ data: { id, name } }: { data: MediaItem.Track }) {
  const { surfaceVariant } = useTheme().colors;
  return (
    <View className="flex-row gap-2">
      <Ripple
        onPress={() => Queue.add({ id, name })}
        color="surfaceVariant"
        className="h-12 shrink grow flex-row items-center justify-center gap-2 rounded-lg px-2"
        style={{ backgroundColor: withAlpha(surfaceVariant, 0.6) }}
      >
        <Icon name="list-start" />
        <TText textKey="feat.queue.extra.playNext" numberOfLines={1} />
      </Ripple>
      <Ripple
        onPress={() => Queue.addToEnd({ id, name })}
        color="surfaceVariant"
        className="h-12 shrink grow flex-row items-center justify-center gap-2 rounded-full px-2"
        style={{ backgroundColor: surfaceVariant }}
      >
        <Icon name="list-end" />
        <TText textKey="feat.queue.extra.playLast" numberOfLines={1} />
      </Ripple>
    </View>
  );
}

function Metadata({
  data: { bitrate, sampleRate, size, modificationTime, uri, format, duration },
}: {
  data: MediaItem.Track;
}) {
  const { surface, surfaceVariant } = useTheme().colors;
  return (
    <View style={{ backgroundColor: surface }} className="gap-3 rounded-lg p-3">
      <Marquee contentContainerClassName="grow flex-row justify-between gap-2">
        <Text size="xs">
          {bitrate !== null ? abbreviateBitRate(bitrate) : "—"}
        </Text>
        <Text size="xs">{sampleRate !== null ? `${sampleRate} Hz` : "—"}</Text>
        <Text size="xs">{abbreviateSize(size)}</Text>
        <View className="flex-row items-center gap-1">
          <Icon name="pencil" size={16} />
          <Text size="xs">{Epoch.toDateAbbreviation(modificationTime)}</Text>
        </View>
      </Marquee>
      <Divider />
      <View className="flex-row items-center gap-2">
        <Marquee>
          <Text size="xs">{uri}</Text>
        </Marquee>
        {format ? (
          <View
            className="rounded-sm p-1 px-1.5"
            style={{ backgroundColor: surfaceVariant }}
          >
            <Text size="xs">{format.toUpperCase()}</Text>
          </View>
        ) : null}
        <View
          className="flex-row items-center gap-1 rounded-sm p-1 px-1.5"
          style={{ backgroundColor: surfaceVariant }}
        >
          <Icon name="time" size={16} />
          <Text size="xs">{Seconds.toReadableTime(duration)}</Text>
        </View>
      </View>
    </View>
  );
}
