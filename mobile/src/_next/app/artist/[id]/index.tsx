// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { PagePlaceholder } from "~/navigation/components/Placeholder";
import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useArtist } from "./_loader";
import { EditArtistSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import type { MediaItem } from "~/_next/data/types";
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
import { isString } from "~/_next/shared/utils/validation";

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

type LinkLabel = { label: string; onPress: VoidFunction; enabled: boolean };

type LazyListData =
  | { type: "label"; key: string; data: string | LinkLabel }
  | { type: "divider"; key?: never; data?: never }
  | { type: "empty"; key: string; data?: never }
  | { type: "album"; key: string; data: MediaItem.DisplayAlbum }
  | { type: "track"; key: string; data: MediaItem.DisplayTrack }
  | { type: "genre"; key?: never; data: string[] };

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

  const combinedData = useMemo(() => {
    const results: LazyListData[] = [];

    if (limitedTopTracks.length > 0) {
      results.push({
        type: "label",
        key: "top-track",
        data: {
          label: t("feat.recap.extra.top", { name: t("term.tracks") }),
          onPress: () =>
            navigation.navigate("ArtistTopTracks", { id: source.id }),
          enabled: canLinkToTopTracks,
        },
      });
      for (const data of limitedTopTracks) {
        if (EmptyItem.is(data)) {
          results.push({ type: "empty", key: `empty-${data.id}` });
        } else {
          results.push({ type: "track", key: `top-${data.id}`, data });
        }
      }
    }

    [
      [discography.albums, "albums"] as const,
      [discography.eps, "eps"] as const,
    ].forEach(([items, i18nKey]) => {
      if (items.length === 0) return;
      results.push({ type: "label", key: i18nKey, data: t(`term.${i18nKey}`) });
      for (const data of items) {
        results.push({ type: "album", key: data.id, data });
      }
    });

    if (discography.singles.length > 0) {
      results.push({ type: "label", key: "singles", data: t("term.singles") });
      for (const data of discography.singles) {
        results.push({ type: "track", key: data.id, data: data });
      }
    }

    if (related.albums.length > 0 || related.genres.length > 0) {
      results.push({ type: "divider" });
    }

    if (related.albums.length > 0) {
      results.push({ type: "label", key: "appear", data: t("term.appearsIn") });
      for (const data of related.albums) {
        results.push({ type: "album", key: data.id, data });
      }
    }

    if (related.genres.length > 0) {
      results.push({ type: "genre", data: related.genres });
    }

    return results;
  }, [
    t,
    navigation,
    source.id,
    canLinkToTopTracks,
    limitedTopTracks,
    discography,
    related,
  ]);

  return (
    <LegendList
      numColumns={totalColumns}
      data={combinedData}
      keyExtractor={(item) => `${item.type}-${item.key}`}
      renderItem={({ item: { type, data } }) => {
        if (type === "label") {
          if (isString(data)) return <MediaListLayout.Label label={data} />;
          return (
            <Ripple
              onPress={data.onPress}
              disabled={!data.enabled}
              className="-mx-4 flex-row items-center px-4 py-1.5"
            >
              <Marquee wrapperClassName="grow-0">
                <Text bold size="title1">
                  {data.label}
                </Text>
              </Marquee>
              {data.enabled ? (
                <Icon name={OnRTL.decide("left", "right")} size={32} />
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
              onPress={() => navigation.navigate("Album", { id: data.id })}
            />
          );
        } else if (type === "track") {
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
                  onPress={() => navigation.navigate("Genre", { id: genre })}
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
        if (type === "album") layout.span = trackColCnt;
        else if (type === "track" || type === "empty") {
          layout.span = albumColCnt;
        } else layout.span = totalColumns;
      }}
      ListHeaderComponent={Header}
      contentContainerClassName="gap-1.5 px-4"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
}
