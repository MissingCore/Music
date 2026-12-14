// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useArtist } from "./_loader";
import { EditArtistSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { EmptyItem } from "~/_next/shared/ui/_primitives/empty";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { columnMajorOrder } from "~/_next/shared/utils/object";

type ScreenData = ExtractQueryData<typeof useArtist>;

type Props = StaticScreenProps<{ id: string }>;

export default function Artist({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { error, data } = useArtist(id);
  const sheetRef = useSheetRef();

  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.artist") })} />
    );
  return (
    <AdaptiveLayout artwork={data.artwork}>
      <MediaListLayout.Accessories />
      <EditArtistSheet
        ref={sheetRef}
        _ctx={{ id, name: data.name, artwork: data.artwork }}
      />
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
  const { trackColCnt } = MediaListLayout.useMixedListColumns();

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
    const results: MediaListLayout.MixedListData[] = [];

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
        if (EmptyItem.is(data)) results.push({ type: "empty", key: data.id });
        else results.push({ type: "track", key: `top-${data.id}`, data });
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
        results.push({ type: "track", key: data.id, data });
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
    <MediaListLayout.MixedList
      data={combinedData}
      ListHeaderComponent={Header}
    />
  );
}
