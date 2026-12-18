// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { usePlaylist } from "./_loader";

import type { ExtractQueryData } from "~/lib/react-query";
import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { useSearchStore } from "~/_next/shared/modules/search";
import { containSorter } from "~/_next/shared/modules/search/utils";
import { TText } from "~/_next/shared/ui/typography";

type ScreenData = ExtractQueryData<typeof usePlaylist>;

type Props = StaticScreenProps<{ id: string }>;

export default function Playlist({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { error, data } = usePlaylist(id);

  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.playlist") })} />
    );

  const LeftActions = [
    <MediaListLayout.ShuffleAction key="shuffle" />,
  ] as unknown as [React.JSX.Element, React.JSX.Element];
  if (id !== FavoritesPlaylistKey)
    LeftActions.push(<Favorite key="favorite" id={id} />);

  return (
    <AdaptiveLayout
      //! FIXME: Temporary until we can handle image arrays.
      artwork={Array.isArray(data.artwork) ? data.artwork[0] : data.artwork}
    >
      <MediaListLayout.Accessories searchEnabled />
      <ScreenContents
        tracks={data.tracks}
        Header={
          <MediaListLayout.Header
            title={
              data.id === FavoritesPlaylistKey
                ? t("term.favoriteTracks")
                : data.name
            }
            //! FIXME: Temporary until we can handle image arrays.
            artwork={
              Array.isArray(data.artwork) ? data.artwork[0]! : data.artwork
            }
            stats={t("plural.track", { count: data.numTracks })}
            duration={data.totalDuration}
            playable={data.numTracks > 0}
            LeftActions={LeftActions}
            RightActions={[
              <MediaListLayout.EditAction
                key="edit"
                onPress={() => navigation.navigate("ModifyPlaylist", { id })}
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

//#region Actions
function Favorite({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q.playlist.isFavorite(id),
    queryFn: () => LocalMediaAdapter.playlist.isFavorite(id),
  });
  const toggleFavoriteStatus = useMutation({
    mutationFn: (currStatus: boolean) =>
      LocalMediaAdapter.playlist.update(id, { isFavorite: !currStatus }),
    onSuccess: () => {
      //! FIXME: Query invalidation is currently "incomplete".
      queryClient.invalidateQueries({ queryKey: q.playlist.isFavorite(id) });
    },
  });

  return (
    <MediaListLayout.FavoriteAction
      status={favoriteStatus}
      toggle={toggleFavoriteStatus}
    />
  );
}
//#endregion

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
