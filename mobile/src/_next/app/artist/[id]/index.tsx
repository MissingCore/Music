// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import type { MediaItem } from "~/_next/adapters/types";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { PagePlaceholder } from "~/navigation/components/Placeholder";
import { GoBack } from "~/_next/navigation/components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useArtist } from "./_loader";
import { EditArtistSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { EmptyItem } from "~/_next/shared/ui/_primitives/empty";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { Ripple } from "~/_next/shared/ui/_primitives/ripple";
import { ChipButton } from "~/_next/shared/ui/button/chip-button";
import { Divider } from "~/_next/shared/ui/divider";
import { ImageCard } from "~/_next/shared/ui/image-item";
import { Marquee } from "~/_next/shared/ui/marquee";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { Text } from "~/_next/shared/ui/typography";
import { OnRTL } from "~/_next/shared/utils/i18n";
import { columnMajorOrder } from "~/_next/shared/utils/object";

type ScreenData = ExtractQueryData<typeof useArtist>;

type Props = StaticScreenProps<{ id: string }>;

export default function Artist({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { isPending, error, data } = useArtist(id);
  const sheetRef = useSheetRef();

  if (isPending)
    return <PagePlaceholder isPending wrapperClassName="pt-safe-offset-18" />;
  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.artist") })} />
    );
  return (
    <AdaptiveLayout artwork={data.artwork}>
      <MediaListLayout.AppBar />
      <EditArtistSheet ref={sheetRef} name={data.name} artwork={data.artwork} />
      <ScreenContents
        discography={data.discography}
        related={data.related}
        topTracks={data.topTracks}
        Header={
          <MediaListLayout.Header
            title={data.name}
            artwork={data.artwork}
            Description={
              <MediaListLayout.Metadata
                stats={t("plural.track", { count: data.numTracks })}
                duration={data.totalDuration}
              />
            }
            Actions={
              <MediaListLayout.ActionBar
                playable={data.numTracks > 0}
                RightActions={[
                  <MediaListLayout.EditAction
                    key="edit"
                    onPress={() => sheetRef.current?.present()}
                  />,
                ]}
              />
            }
          />
        }
      />
    </AdaptiveLayout>
  );
}

function ScreenContents({
  Header,
  topTracks,
  discography,
  related,
}: { Header: React.JSX.Element } & Pick<
  ScreenData,
  "topTracks" | "discography" | "related"
>) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const source = usePlayFromSource();

  const bottomOffset = useBottomActionsOffset();
  const albumColCnt = useLayoutColumn("grid").count;
  const trackColCnt = useLayoutColumn("list").count;
  const totalColumns = trackColCnt * albumColCnt;

  const renderAlbum = useMemo(
    () =>
      MediaListLayout.renderCardFactory<MediaItem.DisplayAlbum>({
        getKey: ({ id }) => `album-${id}`,
        getProps: ({ id, name, artwork, year }) => ({
          artwork,
          label: name,
          supporting: year,
          onPress: () => navigation.navigate("Album", { id }),
        }),
      }),
    [navigation],
  );
  const renderTrack = useMemo(
    () =>
      MediaListLayout.renderItemFactory<MediaItem.DisplayTrack2>({
        getKey: ({ id }) => `track-${id}`,
        getProps: ({ id: trackId, name, artwork, album }) => ({
          id: trackId,
          artwork,
          label: name,
          supporting: album ?? "—",
          onPress: () => PlaybackControls.playFromList({ source, trackId }),
        }),
      }),
    [source],
  );

  const renderedTopTracksCnt = trackColCnt * 5;
  const canLinkToTopTracks = topTracks.length > renderedTopTracksCnt;
  const limitedTopTracks = useMemo(() => {
    const colCount = renderedTopTracksCnt / 5;
    const rowCount = Math.ceil(
      Math.min(renderedTopTracksCnt, topTracks.length) / colCount,
    );

    const tracksSegment = topTracks.slice(0, renderedTopTracksCnt);
    if (colCount === 1 || rowCount === 1) return tracksSegment;

    return columnMajorOrder(tracksSegment, {
      numCol: colCount,
      numRow: rowCount,
      createEmptyItem: ({ row, col }) =>
        EmptyItem.create(`empty-${row}-${col}`),
    });
  }, [topTracks, renderedTopTracksCnt]);

  return (
    <LegendList
      numColumns={totalColumns}
      getItemType={(item: React.JSX.Element) => {
        if (item?.type === MediaListLayout.Label) return "label";
        if (item?.type === ImageCard) return "album-item";
        else if (item?.type === TrackItem) return "track-item";
        else if (item?.type === EmptyItem.Component) return "empty-item";
      }}
      overrideItemLayout={(layout, item: React.JSX.Element) => {
        if (item?.type === ImageCard) layout.span = trackColCnt;
        else if (
          item?.type === TrackItem ||
          item?.type === EmptyItem.Component
        ) {
          layout.span = albumColCnt;
        } else if (item) layout.span = totalColumns;
      }}
      ListHeaderComponent={Header}
      contentContainerClassName="gap-1.5 px-4"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    >
      {limitedTopTracks.length > 0 ? (
        <Ripple
          onPress={() =>
            navigation.navigate("ArtistTopTracks", { id: source.id })
          }
          disabled={!canLinkToTopTracks}
          className="-mx-4 flex-row items-center px-4 py-1.5"
        >
          <Marquee wrapperClassName="grow-0">
            <Text bold size="title1">
              {t("feat.recap.extra.top", { name: t("term.tracks") })}
            </Text>
          </Marquee>
          {canLinkToTopTracks ? (
            <Icon name={OnRTL.decide("left", "right")} size={32} />
          ) : null}
        </Ripple>
      ) : null}
      {limitedTopTracks.map(renderTrack)}

      {MediaListLayout.renderLabel(t("term.albums"), discography.albums)}
      {discography.albums.map(renderAlbum)}

      {MediaListLayout.renderLabel(t("term.eps"), discography.eps)}
      {discography.eps.map(renderAlbum)}

      {MediaListLayout.renderLabel(t("term.singles"), discography.singles)}
      {discography.singles.map(renderTrack)}

      {related.albums.length > 0 || related.genres.length > 0 ? (
        <Divider className="mt-4" />
      ) : null}

      {MediaListLayout.renderLabel(t("term.appearsIn"), related.albums)}
      {related.albums.map(renderAlbum)}

      {related.genres.length > 0 ? (
        <View className="mt-4 flex-row flex-wrap gap-1.5">
          {related.genres.map((genre) => (
            <ChipButton
              key={genre}
              label={genre}
              onPress={() => navigation.navigate("Genre", { id: genre })}
            />
          ))}
        </View>
      ) : null}
    </LegendList>
  );
}
