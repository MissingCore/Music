// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { TrueSheet } from "@lodev09/react-native-true-sheet";
import { useNavigation, useNavigationState } from "@react-navigation/native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import type { SupportedIconName } from "~/resources/icons";
import { Icon } from "~/resources/icons";
import { toggleTrackInPlaylist } from "~/data/track/api";
import {
  useHideTrack,
  useToggleTrackInPlaylist,
  useTrackFavoriteStatus,
  useTrackPlaylists,
} from "~/data/track/queries";
import type { Track } from "~/data/track/types";
import { Queue } from "~/stores/Playback/actions";
import { usePreferenceStore } from "~/stores/Preference/store";
import { useSessionStore } from "~/stores/Session/store";

import { TrackArtworkSheet } from "~/navigation/sheets/ArtworkSheet";

import { shareFile } from "~/lib/file-system";
import { mutateGuard } from "~/lib/react-query";
import { Epoch, Seconds } from "~/utils/date";
import { abbreviateBitRate, abbreviateSize } from "~/utils/number";
import { Pressable } from "~/components/Base/Pressable";
import { Divider } from "~/components/Divider";
import { IconButton } from "~/components/Form/Button/Icon";
import { Marquee } from "~/components/Marquee";
import { DetachedSheet } from "~/components/Sheet";
import { SheetButtonGroup } from "~/components/Sheet/SheetButtonGroup";
import { useSheetRef } from "~/components/Sheet/useSheetRef";
import { StyledText } from "~/components/Typography/StyledText";
import { FavoritesPlaylistKey } from "~/modules/media/constants";
import { AddToPlaylistsSheetBase } from "~/modules/media/components/AddToPlaylistsSheetBase";
import { ArtistsLink } from "~/modules/media/components/ArtistsLink";
import { MediaImage } from "~/modules/media/components/MediaImage";

const TRACK_GLOBAL_SHEET_KEY = "TrackSheet";
const TRACK_PLAYLIST_GLOBAL_SHEET_KEY = "TrackToPlaylistsSheet";

/** Displays information about a track and enables adding it to playlists. */
export function TrackSheet() {
  const data = useSessionStore((s) => s.displayedTrack);
  const trackArtworkSheetRef = useSheetRef();

  return (
    <>
      <DetachedSheet globalKey={TRACK_GLOBAL_SHEET_KEY} gap={16}>
        {data !== null ? (
          <>
            <TrackIntro data={data} />
            <TrackMetadata data={data} />
            <IconActions
              data={data}
              editArtwork={() => trackArtworkSheetRef.current?.present()}
            />
            <QueueActions id={data.id} name={data.name} />
          </>
        ) : null}
      </DetachedSheet>
      <TrackToPlaylistsSheet key={data?.id} id={data?.id ?? ""} />
      {data !== null ? (
        <TrackArtworkSheet ref={trackArtworkSheetRef} id={data.id} />
      ) : null}
    </>
  );
}

//#region AddToPlaylist Sheet
function TrackToPlaylistsSheet({ id }: { id: string }) {
  const { data: inList } = useTrackPlaylists(id);
  const insertAtEnd = usePreferenceStore((s) => s.playlistTrackInsertOrder);

  const onToggleInPlaylist = useCallback(
    async (playlistName: string) => {
      await toggleTrackInPlaylist({ trackId: id, playlistName }, insertAtEnd);
    },
    [id, insertAtEnd],
  );

  return (
    <AddToPlaylistsSheetBase
      name={TRACK_PLAYLIST_GLOBAL_SHEET_KEY}
      initiallyInLists={inList}
      onToggleInPlaylist={onToggleInPlaylist}
    />
  );
}
//#endregion

//#region Introduction
function TrackIntro({ data }: { data: Track }) {
  const navigation = useNavigation();
  const currNavRoutes = useNavigationState((s) => s.routes);

  const onNowPlaying = currNavRoutes.at(-1)?.name === "NowPlaying";

  return (
    <View className="flex-row items-end gap-2">
      <MediaImage
        type="track"
        size={64}
        source={data.artwork}
        className="rounded-sm"
      />
      <View className="shrink py-1">
        <Marquee color="surfaceBright">
          <StyledText style={{ fontSize: 18 }} className="leading-tight">
            {data.name}
          </StyledText>
        </Marquee>
        <ArtistsLink
          artists={data.artists}
          beforeNavigation={() => TrueSheet.dismiss(TRACK_GLOBAL_SHEET_KEY)}
          popStrategy={onNowPlaying ? "popScreen" : undefined}
          marqueeShadowColor="surfaceBright"
        />
        {data.albumName ? (
          <Marquee color="surfaceBright">
            <Pressable
              onPress={sheetAction(() => {
                if (onNowPlaying) navigation.goBack();
                navigation.navigate("Album", { id: data.albumId! });
              })}
            >
              <StyledText dim>{data.albumName}</StyledText>
            </Pressable>
          </Marquee>
        ) : null}
      </View>
    </View>
  );
}
//#endregion

//#region Metadata
function TrackMetadata({ data }: { data: Track }) {
  return (
    <View className="gap-4 rounded-md bg-surfaceContainerLowest p-4">
      <Marquee
        color="surfaceContainerLowest"
        contentContainerClassName="grow justify-between gap-4"
      >
        <StyledText className="text-xxs/tight">
          {data.bitrate !== null ? abbreviateBitRate(data.bitrate) : "—"}
        </StyledText>
        <StyledText className="text-xxs/tight">
          {data.sampleRate !== null ? `${data.sampleRate} Hz` : "—"}
        </StyledText>
        <StyledText className="text-xxs/tight">
          {abbreviateSize(data.size)}
        </StyledText>
        <View className="flex-row items-center gap-1">
          <Icon name="edit" size={14} />
          <StyledText className="text-xxs/tight">
            {Epoch.toDateAbbreviation(data.modificationTime)}
          </StyledText>
        </View>
      </Marquee>
      <Divider />
      <View className="flex-row items-center justify-between gap-4">
        <Marquee color="surfaceContainerLowest">
          <StyledText className="text-xxs/tight">{data.uri}</StyledText>
        </Marquee>
        <View className="flex-row gap-2">
          {data.format ? <Badge>{data.format.toUpperCase()}</Badge> : null}
          <Badge icon="schedule">{Seconds.toReadableTime(data.duration)}</Badge>
        </View>
      </View>
    </View>
  );
}
//#endregion

//#region Actions
/** Actions that can be understood with just an icon. */
function IconActions(props: { data: Track; editArtwork: VoidFunction }) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { data: favoriteStatus } = useTrackFavoriteStatus(props.data.id);
  const toggleInPlaylist = useToggleTrackInPlaylist(props.data.id);
  const hideTrack = useHideTrack();

  const favStatus = favoriteStatus ?? false;
  const isFav = toggleInPlaylist.isPending ? !favStatus : favStatus;

  return (
    <View className="flex-row justify-between gap-1 rounded-md bg-surfaceContainerLowest px-1">
      <IconButton
        icon={`favorite${isFav ? "-filled" : ""}`}
        accessibilityLabel={t(`term.${isFav ? "unF" : "f"}avorite`)}
        onPress={() => mutateGuard(toggleInPlaylist, FavoritesPlaylistKey)}
        size="md"
      />
      <IconButton
        icon="playlist-add"
        accessibilityLabel={t("feat.modalTrack.extra.addToPlaylist")}
        onPress={sheetAction(() => TrueSheet.present("TrackToPlaylistsSheet"))}
        size="md"
      />
      <IconButton
        icon="edit"
        accessibilityLabel={t("form.edit")}
        onPress={sheetAction(() =>
          navigation.navigate("ModifyTrack", { id: props.data.id }),
        )}
        size="md"
      />
      <IconButton
        icon="image"
        accessibilityLabel={t("feat.artwork.extra.change")}
        onPress={sheetAction(props.editArtwork)}
        size="md"
      />
      <IconButton
        icon="delete"
        accessibilityLabel={t("template.entryHide", { name: props.data.name })}
        onPress={sheetAction(() =>
          mutateGuard(hideTrack, { track: props.data }),
        )}
        size="md"
      />
      <IconButton
        icon="share"
        accessibilityLabel={t("term.share")}
        onPress={sheetAction(() => shareFile(props.data.uri))}
        size="md"
      />
    </View>
  );
}

/** Buttons to add the track to the queue. */
function QueueActions({ id, name }: Record<"id" | "name", string>) {
  return (
    <SheetButtonGroup
      leftButton={{
        textKey: "feat.queue.extra.playNext",
        onPress: sheetAction(() => Queue.add({ id, name })),
        Leading: <Icon name="queue-music" />,
      }}
      rightButton={{
        textKey: "feat.queue.extra.playLast",
        onPress: sheetAction(() => Queue.addToEnd({ id, name })),
        Leading: <Icon name="low-priority" />,
      }}
    />
  );
}
//#endregion

//#region Track Sheet Helpers
function Badge(props: { icon?: SupportedIconName; children: string }) {
  return (
    <View className="flex-row items-center gap-1 rounded-[6px] bg-surfaceContainerHigh px-2 py-1">
      {props.icon ? <Icon name={props.icon} size={14} /> : null}
      <StyledText className="text-xxs/tight">{props.children}</StyledText>
    </View>
  );
}

/** Calls action after dismissing sheet. */
function sheetAction(onPress: VoidFunction) {
  return () => {
    TrueSheet.dismiss(TRACK_GLOBAL_SHEET_KEY);
    onPress();
  };
}
//#endregion
