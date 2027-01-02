// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { usePreferenceStore } from "~/stores/Preference/store";
import { PreferenceTogglers } from "~/stores/Preference/actions";
import { useRescanForTracks } from "~/modules/startup/scanning/core/rescan";

import { ListLayout } from "~/navigation/layouts/ListLayout";
import { MinDurationSheet } from "./sheets/MinDurationSheet";
import { ScanFilterListSheet } from "./sheets/ScanFilterListSheet";
import { SeparatorsSheet } from "./sheets/SeparatorsSheet";

import { getAPIVersionCode } from "~/lib/device";
import { mutateGuard } from "~/lib/react-query";
import { Switch } from "~/components/Form/Switch";
import { SegmentedList } from "~/components/List/Segmented";
import { ConfirmableAction } from "~/components/Modal";
import type { TrueSheetRef } from "~/components/Sheet/useSheetRef";
import { useSheetRef } from "~/components/Sheet/useSheetRef";

export default function ScanningSettings() {
  const { t } = useTranslation();
  const rescanOnLaunch = usePreferenceStore((s) => s.rescanOnLaunch);
  const insertAtEndOfPlaylist = usePreferenceStore(
    (s) => s.insertAtEndOfPlaylist,
  );
  const rescan = useRescanForTracks();
  const sheetRefs = ScanningConfigurations.useScanningSheetRefs();

  return (
    <>
      <ScanningConfigurations.Sheets {...sheetRefs} />
      <ListLayout>
        <SegmentedList>
          <SegmentedList.Item
            labelText="feat.rescan.title"
            supportingText={t("feat.rescan.brief")}
            disabled={rescan.isPending}
            onPress={() => mutateGuard(rescan, undefined)}
          />
          <ConfirmableAction
            Component={SegmentedList.Item}
            componentProps={{
              labelText: "feat.deepRescan.title",
              supportingText: t("feat.deepRescan.brief"),
              disabled: rescan.isPending,
              onPress: () => mutateGuard(rescan, true),
            }}
            modalMessage={["feat.deepRescan.title"]}
          />
        </SegmentedList>

        <SegmentedList>
          <SegmentedList.Item
            labelText="feat.rescanOnLaunch.title"
            supportingText={t("feat.rescanOnLaunch.brief")}
            onPress={PreferenceTogglers.toggleKey("rescanOnLaunch")}
            Trailing={<Switch enabled={rescanOnLaunch} />}
          />
          <OptimizedImageSavingSetting />
        </SegmentedList>

        <MediaStoreScannerSetting />

        <ScanningConfigurations.Settings {...sheetRefs} />

        <SegmentedList.Item
          labelText="feat.playlist.extra.insertionOrder"
          onPress={PreferenceTogglers.toggleKey("insertAtEndOfPlaylist")}
          Trailing={<Switch enabled={insertAtEndOfPlaylist} />}
        />
      </ListLayout>
    </>
  );
}

//#region Optimized Image Saving
export function OptimizedImageSavingSetting() {
  const { t } = useTranslation();
  const optimizedImageSave = usePreferenceStore((s) => s.optimizedImageSave);

  return (
    <ConfirmableAction
      Component={SegmentedList.Item}
      componentProps={{
        labelText: "feat.optimizedImageSave.title",
        supportingText: t("feat.optimizedImageSave.brief"),
        onPress: PreferenceTogglers.toggleKey("optimizedImageSave"),
        Trailing: <Switch enabled={optimizedImageSave} />,
      }}
      modalMessage={[
        "feat.optimizedImageSave.description.line1",
        "feat.optimizedImageSave.description.line2",
      ]}
      disableModal={!optimizedImageSave}
    />
  );
}
//#endregion

//#region MediaStore Scanner
export function MediaStoreScannerSetting() {
  const { t } = useTranslation();
  const mediaStoreScanner = usePreferenceStore((s) => s.mediaStoreScanner);
  const albumArtistFallback = usePreferenceStore(
    (s) => s.albumArtistFallbackToArtist,
  );

  return (
    <SegmentedList>
      {getAPIVersionCode() >= 30 ? (
        <SegmentedList.Item
          labelText="feat.scanning.extra.useMediaStore"
          supportingText={t("feat.scanning.extra.useMediaStoreBrief")}
          onPress={PreferenceTogglers.toggleKey("mediaStoreScanner")}
          Trailing={<Switch enabled={mediaStoreScanner} />}
        />
      ) : null}
      <SegmentedList.Item
        labelText="feat.albumArtistFallback.title"
        supportingText={t("feat.albumArtistFallback.description")}
        onPress={PreferenceTogglers.toggleKey("albumArtistFallbackToArtist")}
        Trailing={<Switch enabled={albumArtistFallback} />}
      />
    </SegmentedList>
  );
}
//#endregion

//#region Scanning Configurations
type ScanningSheetRefs = {
  allowListSheetRef: TrueSheetRef;
  blockListSheetRef: TrueSheetRef;
  minDurationSheetRef: TrueSheetRef;
  separatorsSheetRef: TrueSheetRef;
};

export const ScanningConfigurations = {
  /** All settings which affects the content which gets saved. */
  Settings: memo(function ScanningConfigurations(props: ScanningSheetRefs) {
    const { t } = useTranslation();
    const allowList = usePreferenceStore((s) => s.listAllow);
    const blockList = usePreferenceStore((s) => s.listBlock);
    const ignoreDuration = usePreferenceStore((s) => s.minSeconds);
    const delimiters = usePreferenceStore((s) => s.separators);

    return (
      <>
        <SegmentedList>
          <SegmentedList.Item
            labelText="feat.listAllow.title"
            supportingText={t("plural.entry", { count: allowList.length })}
            onPress={() => props.allowListSheetRef.current?.present()}
          />
          <SegmentedList.Item
            labelText="feat.listBlock.title"
            supportingText={t("plural.entry", { count: blockList.length })}
            onPress={() => props.blockListSheetRef.current?.present()}
          />
          <SegmentedList.Item
            labelText="feat.minTrackDuration.title"
            supportingText={t("plural.second", { count: ignoreDuration })}
            onPress={() => props.minDurationSheetRef.current?.present()}
          />
        </SegmentedList>

        <SegmentedList.Item
          labelText="feat.separators.title"
          supportingText={t("plural.entry", { count: delimiters.length })}
          onPress={() => props.separatorsSheetRef.current?.present()}
        />
      </>
    );
  }),

  /**
   * Sheets used in `<ScanningConfigurations.Settings />`. We can't define
   * them inside the component as React Native will throw the annoying
   * "VirtualizedLists should never be nested inside plain ScrollViews"
   * error message even though it's fine.
   */
  Sheets: memo(function ScanningConfigurationsSheets(props: ScanningSheetRefs) {
    return (
      <>
        <ScanFilterListSheet
          ref={props.allowListSheetRef}
          listType="listAllow"
        />
        <ScanFilterListSheet
          ref={props.blockListSheetRef}
          listType="listBlock"
        />
        <MinDurationSheet ref={props.minDurationSheetRef} />
        <SeparatorsSheet ref={props.separatorsSheetRef} />
      </>
    );
  }),

  /** Simple way of getting access to all the necessary sheet refs. */
  useScanningSheetRefs() {
    const allowListSheetRef = useSheetRef();
    const blockListSheetRef = useSheetRef();
    const minDurationSheetRef = useSheetRef();
    const separatorsSheetRef = useSheetRef();

    return useMemo(
      () => ({
        allowListSheetRef,
        blockListSheetRef,
        minDurationSheetRef,
        separatorsSheetRef,
      }),
      [
        allowListSheetRef,
        blockListSheetRef,
        minDurationSheetRef,
        separatorsSheetRef,
      ],
    );
  },
};
//#endregion
