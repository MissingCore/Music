// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useTranslation } from "react-i18next";
import { View } from "react-native";

import type { MediaItem } from "~/_next/adapters/types";

import { shareFile } from "~/lib/file-system";
import { atom, useAtom } from "~/_next/utils/atom";
import { TrackFavoriteButton } from "~/_next/components/button-favorite";
import { IconButton } from "~/_next/components/button-icon";
import { TransitionGradient } from "~/_next/components/gradient";
import { Marquee } from "~/_next/components/marquee";
import { MediaImage } from "~/_next/components/media-image";
import type { SheetRef } from "~/_next/components/sheet";
import { ScrollableSheet } from "~/_next/components/sheet";
import { Text } from "~/_next/components/typography";

type TrackSheetData = MediaItem.Track | null;

const dataAtom = atom<TrackSheetData>(null);
export function setTrackSheetData(data: TrackSheetData) {
  dataAtom.set(data);
}

export function TrackSheet(props: { ref: SheetRef }) {
  const data = useAtom(dataAtom);

  return (
    <ScrollableSheet
      ref={props.ref}
      header={<></>}
      contentContainerClassName="p-2"
    >
      {data ? (
        <>
          <Header data={data} />
        </>
      ) : null}
    </ScrollableSheet>
  );
}

function Header({
  data: { id, name, artwork, artists, uri },
}: {
  data: MediaItem.Track;
}) {
  const { t } = useTranslation();
  return (
    <View className="relative overflow-hidden rounded-t-lg">
      <MediaImage src={artwork} className="h-36 w-full" />
      <TransitionGradient color="background" className="absolute inset-0" />
      <View
        onLayout={(e) => console.log(e.nativeEvent.layout.height)}
        className="absolute inset-x-0 bottom-0 flex-row items-center gap-2 p-2"
      >
        <View className="shrink grow">
          <Marquee>
            <Text bold size="lg">
              {name}
            </Text>
          </Marquee>
          {artists ? (
            <Marquee>
              <Text color="textMuted" size="sm">
                {artists.join(", ")}
              </Text>
            </Marquee>
          ) : null}
        </View>
        <View className="flex-row items-center">
          <TrackFavoriteButton id={id} />
          <IconButton
            icon="share"
            accessibilityLabel={t("term.share")}
            onPress={() => shareFile(uri)}
          />
        </View>
      </View>
    </View>
  );
}
