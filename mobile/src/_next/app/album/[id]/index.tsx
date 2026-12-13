// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useNavigation } from "@react-navigation/native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useAlbum } from "./_loader";

import type { ExtractQueryData } from "~/lib/react-query";
import type { MediaItem } from "~/_next/data/types";
import { SequenceNumber } from "~/_next/features/media/components/sequence-number";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { EmptyItem } from "~/_next/shared/ui/_primitives/empty";
import { ChipButton } from "~/_next/shared/ui/button/chip-button";
import { Divider } from "~/_next/shared/ui/divider";
import { ImageCard } from "~/_next/shared/ui/image-item";
import { Seconds } from "~/_next/shared/utils/date";
import { columnMajorOrder } from "~/_next/shared/utils/object";
import { isString } from "~/_next/shared/utils/validation";

type ScreenData = ExtractQueryData<typeof useAlbum>;
type ScreenTrack = ScreenData["tracks"][number];

type Props = StaticScreenProps<{ id: string }>;

export default function Album({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { error, data } = useAlbum(id);

  const stats: string[] = [];
  if (data?.year) stats.push(data.year);
  if (data?.numTracks) stats.push(t("plural.track", { count: data.numTracks }));

  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.album") })} />
    );
  return (
    <AdaptiveLayout artwork={data.artwork}>
      <MediaListLayout.Accessories />
      <ScreenContents
        tracks={data.tracks}
        related={data.related}
        Header={
          <MediaListLayout.Header
            title={data.name}
            artwork={data.artwork}
            Description={
              <MediaListLayout.Metadata
                stats={stats.join(" • ")}
                duration={data.totalDuration}
              />
            }
            Actions={
              <MediaListLayout.ActionBar playable={data.numTracks > 0} />
            }
          />
        }
      />
    </AdaptiveLayout>
  );
}

type LazyListData =
  | { type: "label"; key: string; data: string }
  | { type: "divider"; key?: never; data?: never }
  | { type: "empty"; key: string; data?: never }
  | { type: "artist"; key: string; data: MediaItem.SchemaBase }
  | { type: "track"; key: string; data: ScreenTrack }
  | { type: "genre"; key?: never; data: string[] };

function ScreenContents({
  Header,
  tracks,
  related,
}: { Header: React.JSX.Element } & Pick<ScreenData, "tracks" | "related">) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const source = usePlayFromSource();

  const bottomOffset = useBottomActionsOffset();
  const albumColCnt = useLayoutColumn("grid").count;
  const trackColCnt = useLayoutColumn("list").count;
  const totalColumns = trackColCnt * albumColCnt;

  const albumArtists = new Set(related.artists.map((a) => a.name));

  const trackGroups = useMemo(() => {
    const discTracks = new Map<number, ScreenTrack[]>();

    const ungroupedTracks: ScreenTrack[] = [];
    for (const track of tracks) {
      if (track.disc == null) {
        ungroupedTracks.push(track);
      } else {
        const group = discTracks.get(track.disc);
        if (group) group.push(track);
        else discTracks.set(track.disc, [track]);
      }
    }

    const groups: Array<{
      disc: number | null;
      tracks: ScreenTrack[];
    }> = Array.from(discTracks, ([disc, tracks]) => ({ disc, tracks }));

    //? If we have only a single disc, don't render disc number.
    if (groups.length <= 1) {
      const allTracks = [...(groups[0]?.tracks ?? []), ...ungroupedTracks];
      return allTracks.length > 0 ? [{ disc: null, tracks: allTracks }] : [];
    }

    if (ungroupedTracks.length > 0) {
      groups.push({ disc: null, tracks: ungroupedTracks });
    }

    return groups;
  }, [tracks]);

  const combinedData = useMemo(() => {
    const results: LazyListData[] = [];

    for (const { disc, tracks: discTracks } of trackGroups) {
      if (disc !== null) {
        results.push({
          type: "label",
          key: `disc-${disc}`,
          data: t("term.disc", { count: disc }),
        });
      }
      const reorderedTracks = columnMajorOrder(discTracks, {
        numCol: trackColCnt,
        numRow: Math.ceil(discTracks.length / trackColCnt),
        createEmptyItem: ({ row, col }) =>
          EmptyItem.create(`${disc ?? "ungrouped"}-empty-${row}-${col}`),
      });
      for (const data of reorderedTracks) {
        if (EmptyItem.is(data)) results.push({ type: "empty", key: data.id });
        else results.push({ type: "track", key: `top-${data.id}`, data });
      }
    }

    if (related.artists.length > 0 || related.genres.length > 0) {
      results.push({ type: "divider" });
    }

    if (related.artists.length > 0) {
      results.push({ type: "label", key: "appear", data: t("term.artists") });
      for (const data of related.artists) {
        results.push({ type: "artist", key: data.id, data });
      }
    }

    if (related.genres.length > 0) {
      results.push({ type: "genre", data: related.genres });
    }

    return results;
  }, [t, trackColCnt, trackGroups, related]);

  return (
    <MediaListLayout.ScrollableLegendList
      numColumns={totalColumns}
      data={combinedData}
      keyExtractor={(item) => `${item.type}-${item.key}`}
      renderItem={({ item: { type, data } }) => {
        if (type === "label") {
          return <MediaListLayout.Label label={data} />;
        } else if (type === "divider") {
          return <Divider className="mt-4" />;
        } else if (type === "empty") {
          return <EmptyItem.Component />;
        } else if (type === "artist") {
          return (
            <ImageCard
              label={data.name}
              artwork={data.artwork}
              onPress={() => navigation.navigate("Artist", { id: data.id })}
              fallback="face"
              squircle
            />
          );
        } else if (type === "track") {
          const extraArtists = (data.artists ?? []).filter(
            (a) => !albumArtists.has(a),
          );
          let supporting = Seconds.toReadableTime(data.duration);
          if (extraArtists.length > 0)
            supporting += ` • ${extraArtists.join(", ")}`;

          return (
            <TrackItem
              id={data.id}
              label={data.name}
              supporting={supporting}
              artwork={null}
              Leading={<SequenceNumber value={data.track ?? "—"} />}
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
        if (type === "artist") layout.span = trackColCnt;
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
