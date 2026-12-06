// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { StaticScreenProps } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { PlaybackControls } from "~/stores/Playback/actions";

import { useBottomActionsOffset } from "~/navigation/components/BottomActions/useBottomActions";
import { PagePlaceholder } from "~/navigation/components/Placeholder";
import { GoBack } from "~/_next/navigation/components/go-back";
import { AdaptiveLayout } from "~/_next/app/_layouts/adaptive-layout";
import * as MediaListLayout from "~/_next/app/_layouts/media-list-layout";
import { useArtist } from "./_loader";

import type { ExtractQueryData } from "~/lib/react-query";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { useSearchStore } from "~/_next/shared/modules/search";
import { containSorter } from "~/_next/shared/modules/search/utils";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { TText } from "~/_next/shared/ui/typography";

type Props = StaticScreenProps<{ id: string }>;

type ScreenData = ExtractQueryData<typeof useArtist>;

export default function ArtistTopTracks({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { isPending, error, data } = useArtist(id);

  if (isPending)
    return <PagePlaceholder isPending wrapperClassName="pt-safe-offset-18" />;
  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.artist") })} />
    );
  return (
    <AdaptiveLayout artwork={data.artwork}>
      <MediaListLayout.AppBar searchEnabled />
      <ScreenContents topTracks={data.topTracks} />
    </AdaptiveLayout>
  );
}

function ScreenContents({ topTracks }: Pick<ScreenData, "topTracks">) {
  const source = usePlayFromSource();
  const bottomOffset = useBottomActionsOffset();
  const trackColCnt = useLayoutColumn("list").count;

  const filteredTracks = useSearchStore(
    useShallow((s) => containSorter(topTracks, s.query, ["name", "album"])),
  );

  return (
    <LegendList
      numColumns={trackColCnt}
      data={filteredTracks}
      keyExtractor={({ id }) => id}
      renderItem={({ item }) => (
        <TrackItem
          id={item.id}
          artwork={item.artwork}
          label={item.name}
          supporting={item.album ?? "—"}
          onPress={() =>
            PlaybackControls.playFromList({ source, trackId: item.id })
          }
        />
      )}
      ListEmptyComponent={
        <View className="p-8">
          <TText textKey="err.msg.noResults" center />
        </View>
      }
      contentContainerClassName="gap-1.5 px-4 pt-safe-offset-18"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
}
