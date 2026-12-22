// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { usePlaylists } from "~/data/playlist/queries";
import { useViewLayout } from "~/stores/ViewPreference/hooks/useViewLayout";
import { useViewOrder } from "~/stores/ViewPreference/hooks/useViewOrder";

import { PlaylistsViewOptionsSheet } from "~/navigation/sheets/ViewOptionsSheet";
import { NScrollListLayout } from "~/navigation/layouts/NScrollLayout";
import { ContentPlaceholder } from "~/navigation/components/Placeholder";
import { CreatePlaylistSheet } from "~/_next/app/playlist/create";

import type { ExtractQueryData } from "~/lib/react-query";
import { FilledIconButton } from "~/components/Form/Button/Icon";
import { useSheetRef } from "~/_next/shared/ui/overlay/sheet";

type PlaylistData = ExtractQueryData<typeof usePlaylists>[number];

export default function Playlists() {
  const { t } = useTranslation();
  const { isPending, data } = usePlaylists();
  const createSheetRef = useSheetRef();

  const sortedData = useViewOrder("playlist", data);
  const formatData = useCallback(
    (item: PlaylistData) => ({
      id: item.name,
      title: item.name,
      description: t("plural.track", { count: item.trackCount }),
      imageSource: item.artwork,
    }),
    [t],
  );
  const presets = useViewLayout("playlist", sortedData, formatData);

  return (
    <>
      <CreatePlaylistSheet ref={createSheetRef} />
      <NScrollListLayout
        titleKey="term.playlists"
        OptionsSheet={PlaylistsViewOptionsSheet}
        Actions={
          <PlaylistActions
            presentCreateSheet={() => createSheetRef.current?.present()}
          />
        }
        ListEmptyComponent={
          <ContentPlaceholder
            isPending={isPending || presets.data === undefined}
            errMsgKey="err.msg.noPlaylists"
          />
        }
        {...presets}
      />
    </>
  );
}

//#region Actions
/** Actions used on the `/playlist` screen. */
function PlaylistActions(props: { presentCreateSheet: VoidFunction }) {
  const { t } = useTranslation();
  return (
    <FilledIconButton
      icon="add"
      accessibilityLabel={t("form.create")}
      onPress={props.presentCreateSheet}
      theme="primary"
    />
  );
}
//#endregion
