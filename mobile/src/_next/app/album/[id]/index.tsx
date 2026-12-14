// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { usePlaybackStore } from "~/stores/Playback/store";
import { PlaybackControls, PlaybackSettings } from "~/stores/Playback/actions";

import { GoBack } from "~/_next/app/_components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useAlbum } from "./_loader";
import { EditAlbumSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import { mutateGuard } from "~/lib/react-query";
import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { SequenceNumber } from "~/_next/features/media/components/sequence-number";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { EmptyItem } from "~/_next/shared/ui/_primitives/empty";
import { BlurIconButton } from "~/_next/shared/ui/button/icon-button";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { Seconds } from "~/_next/shared/utils/date";
import { columnMajorOrder } from "~/_next/shared/utils/object";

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
  const sheetRef = useSheetRef();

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
      <EditAlbumSheet
        ref={sheetRef}
        _ctx={{
          id,
          name: data.name,
          artwork: data.artwork,
          artists: data.related.artists.map((a) => a.name),
          isEP: data.isEP,
        }}
      />
      <ScreenContents
        tracks={data.tracks}
        related={data.related}
        Header={
          <MediaListLayout.Header
            title={data.name}
            artwork={data.artwork}
            stats={stats.join(" • ")}
            duration={data.totalDuration}
            playable={data.numTracks > 0}
            LeftActions={[
              <Shuffle key="shuffle" />,
              <Favorite key="favorite" id={id} />,
            ]}
            RightActions={[
              <MediaListLayout.EditAction
                key="edit"
                onPress={() => sheetRef.current?.present()}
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
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: favoriteStatus } = useQuery({
    queryKey: q.album.isFavorite(id),
    queryFn: () => LocalMediaAdapter.album.isFavorite(id),
  });
  const toggleFavoriteStatus = useMutation({
    mutationFn: (currStatus: boolean) =>
      LocalMediaAdapter.album.update(id, { isFavorite: !currStatus }),
    onSuccess: () => {
      //! FIXME: Query invalidation is currently "incomplete".
      queryClient.invalidateQueries({ queryKey: q.album.isFavorite(id) });
    },
  });

  const status = favoriteStatus ?? false;
  const isFav = toggleFavoriteStatus.isPending ? !status : status;

  return (
    <BlurIconButton
      icon={isFav ? "star-filled" : "star"}
      accessibilityLabel={t(`term.${isFav ? "unF" : "f"}avorite`)}
      onPress={() => mutateGuard(toggleFavoriteStatus, isFav)}
      size="lg"
    />
  );
}

function Shuffle() {
  const { t } = useTranslation();
  const isActive = usePlaybackStore((s) => s.shuffle);
  return (
    <BlurIconButton
      icon="shuffle"
      accessibilityLabel={t("term.shuffle")}
      onPress={() => PlaybackSettings.toggleShuffle()}
      size="lg"
      style={isActive ? undefined : { backgroundImage: "" }}
    />
  );
}
//#endregion

function ScreenContents({
  Header,
  tracks,
  related,
}: { Header: React.JSX.Element } & Pick<ScreenData, "tracks" | "related">) {
  const { t } = useTranslation();
  const source = usePlayFromSource();
  const { trackColCnt } = MediaListLayout.useMixedListColumns();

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

    //? If we only have "Disc 1", don't render disc number.
    if (groups.length === 1 && groups[0]!.disc === 1) {
      const allTracks = [...(groups[0]?.tracks ?? []), ...ungroupedTracks];
      return allTracks.length > 0 ? [{ disc: null, tracks: allTracks }] : [];
    }

    if (ungroupedTracks.length > 0) {
      groups.push({ disc: null, tracks: ungroupedTracks });
    }

    return groups;
  }, [tracks]);

  const combinedData = useMemo(() => {
    const results: Array<MediaListLayout.MixedListData<ScreenTrack>> = [];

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
        else results.push({ type: "track", key: data.id, data });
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
    <MediaListLayout.MixedList
      data={combinedData}
      ListHeaderComponent={Header}
      renderTrack={(data) => {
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
      }}
    />
  );
}
