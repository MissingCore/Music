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
import { useGenre } from "./_loader";
import { EditGenreSheet } from "./modify";

import type { ExtractQueryData } from "~/lib/react-query";
import { TrackItem } from "~/_next/features/media/components/track-item";
import { usePlayFromSource } from "~/_next/features/media/modules/play-from";
import { useLayoutColumn } from "~/_next/hooks/use-layout-column";
import { useSearchStore } from "~/_next/shared/modules/search";
import { containSorter } from "~/_next/shared/modules/search/utils";
import { LegendList } from "~/_next/shared/ui/_primitives/legend-list";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { TText } from "~/_next/shared/ui/typography";

type ScreenData = ExtractQueryData<typeof useGenre>;

type Props = StaticScreenProps<{ id: string }>;

export default function Genre({
  route: {
    params: { id },
  },
}: Props) {
  const { t } = useTranslation();
  const { isPending, error, data } = useGenre(id);
  const sheetRef = useSheetRef();

  if (isPending)
    return <PagePlaceholder isPending wrapperClassName="pt-safe-offset-18" />;
  if (error)
    return (
      <GoBack message={t("template.notFound", { name: t("term.genre") })} />
    );
  return (
    <AdaptiveLayout artwork={data.artwork}>
      <MediaListLayout.AppBar searchEnabled />
      <EditGenreSheet ref={sheetRef} name={data.name} artwork={data.artwork} />
      <ScreenContents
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
}: { Header: React.JSX.Element } & Pick<ScreenData, "topTracks">) {
  const source = usePlayFromSource();
  const bottomOffset = useBottomActionsOffset();
  const trackColCnt = useLayoutColumn("list").count;

  const filteredTracks = useSearchStore(
    useShallow((s) => containSorter(topTracks, s.query, ["name", "artistStr"])),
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
          supporting={item.artistStr ?? "—"}
          onPress={() =>
            PlaybackControls.playFromList({ source, trackId: item.id })
          }
        />
      )}
      ListHeaderComponent={Header}
      ListEmptyComponent={
        <View className="p-8">
          <TText textKey="err.msg.noResults" center />
        </View>
      }
      contentContainerClassName="gap-1.5 px-4"
      contentContainerStyle={{ paddingBottom: bottomOffset }}
    />
  );
}
