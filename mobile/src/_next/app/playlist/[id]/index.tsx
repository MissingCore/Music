// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { usePlaylist } from "./_loader";
import { ExportPlaylistSheet } from "./export";
import { EditPlaylistSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { useSearchStore } from "~/_next/shared/modules/search";
import { containSorter } from "~/_next/shared/modules/search/utils";
import { BlurIconButton } from "~/_next/shared/ui/button/icon-button";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { TText } from "~/_next/shared/ui/typography";

type ScreenData = ExtractQueryData<typeof usePlaylist>;

type Props = StaticScreenProps<{ id: string }>;

export default function Playlist({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { error, data } = usePlaylist(id);
  const editSheetRef = useSheetRef();
  const exportSheetRef = useSheetRef();

  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.playlist") })} />
    );

  const LeftMostActions = [<MediaListLayout.ShuffleAction key="shuffle" />];
  if (id !== FavoritesPlaylistKey)
    LeftMostActions.push(
      <MediaListLayout.FavoriteAction key="favorite" id={id} type="playlist" />,
    );

  const playlistName =
    data.id === FavoritesPlaylistKey ? t("term.favoriteTracks") : data.name;
  //? The "collage" aspect will only be for linking to this screen. For the screen
  //? we'll base everything off the 1st defined artwork.
  const renderedArtwork = Array.isArray(data.artwork)
    ? data.artwork[0] || null
    : data.artwork;

  return (
    <AdaptiveLayout artwork={renderedArtwork}>
      <MediaListLayout.Accessories searchEnabled />
      <EditPlaylistSheet
        ref={editSheetRef}
        _ctx={{
          id,
          name: playlistName,
          artwork: renderedArtwork,
          trackIds: data.tracks.map((t) => t.id),
        }}
      />
      <ExportPlaylistSheet ref={exportSheetRef} id={id} />
      <ScreenContents
        tracks={data.tracks}
        Header={
          <MediaListLayout.Header
            title={playlistName}
            artwork={renderedArtwork}
            stats={t("plural.track", { count: data.numTracks })}
            duration={data.totalDuration}
            playable={data.numTracks > 0}
            Actions={[
              ...LeftMostActions,
              <MediaListLayout.EditAction
                key="edit"
                onPress={() => editSheetRef.current?.present()}
              />,
              <BlurIconButton
                key="export"
                icon="file-export"
                aria-label={t("feat.playlist.extra.m3uExport")}
                onPress={() => exportSheetRef.current?.present()}
                disabled={data.numTracks === 0}
                size="lg"
              />,
              <MediaListLayout.AddToQueueAction
                key="add-to-queue"
                name={data.name}
                trackIds={data.tracks.map(({ id }) => id)}
              />,
            ]}
          />
        }
      />
    </AdaptiveLayout>
  );
}

function ScreenContents({
  Header,
  tracks,
}: { Header: React.JSX.Element } & Pick<ScreenData, "tracks">) {
  const source = usePlayFromSource();
  const bottomOffset = useBottomActionsOffset();
  const trackColCnt = useLayoutColumn("list").count;

  const filteredTracks = useSearchStore(
    useShallow((s) =>
      containSorter(tracks, s.query, ["name", "album", "artistStr"]),
    ),
  );

  return (
    <MediaListLayout.ScrollableLegendList
      numColumns={trackColCnt}
      data={filteredTracks}
      keyExtractor={({ id }) => id}
      renderItem={({ item }) => (
        <TrackItem
          id={item.id}
          artwork={item.artwork}
          label={item.name}
          supporting={item.artistStr ?? "—"}
          onPress={() =>
            PlaybackControls.playFromList({ source, trackId: item.id })
          }
        />
      )}
      ListHeaderComponent={Header}
      ListEmptyComponent={
        <View className="p-8">
          <TText
            textKey={`err.msg.no${tracks.length === 0 ? "Tracks" : "Results"}`}
            center
          />
        </View>
      }
      contentContainerClassName="gap-1.5 px-4"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
}
