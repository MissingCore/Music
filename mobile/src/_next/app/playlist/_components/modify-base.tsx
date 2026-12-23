// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { DragListRenderItemInfo } from "@missingcore/ui/drag-list";
import { DragList, useDragListState } from "@missingcore/ui/drag-list";
import { toast } from "@missingcore/ui/toast";
import { useQuery } from "@tanstack/react-query";
import { createContext, use, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as v from "valibot";

import { q } from "~/_next/data/key-store";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import type { MediaItem } from "~/_next/data/types";
import { DBSearchSheet } from "~/_next/features/media/modules/search/sheet";
import type { SearchCallback } from "~/_next/features/media/modules/search/types";
import { FavoritesPlaylistKey } from "~/_next/features/media/tokens";
import { sanitizePlaylistName } from "~/_next/features/media/utils";
import { useFormContext } from "~/_next/shared/modules/form";
import {
  InputLabel,
  createTypedFormInputs,
} from "~/_next/shared/modules/form/form-input";
import { FormSheet } from "~/_next/shared/modules/form/form-sheet";
import { Validator } from "~/_next/shared/modules/form/tokens";
import { useTheme } from "~/_next/shared/modules/theme";
import { cn } from "~/_next/shared/modules/theme/utils";
import { Icon } from "~/_next/shared/ui/_primitives/icon";
import { IconButton } from "~/_next/shared/ui/button/icon-button";
import { ImageListItem } from "~/_next/shared/ui/image-item";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import { SheetLegendList, useSheetRef } from "~/_next/shared/ui/overlay/sheet";
import { TText } from "~/_next/shared/ui/typography";
import { moveArray } from "~/_next/shared/utils/object";

//#region Schema
const PlaylistFormSchema = v.object({
  // Context
  initArtwork: Validator.NullableString,
  // Actual Fields
  name: v.pipe(
    Validator.NonEmptyString,
    v.check((str) => {
      try {
        sanitizePlaylistName(str);
        return true;
      } catch {
        return false;
      }
    }, "Invalid playlist name."),
    v.transform(sanitizePlaylistName),
  ),
  artwork: Validator.NullableString,
  trackIds: v.pipe(v.array(Validator.NonEmptyString)),
});

export type PlaylistForm = v.InferOutput<typeof PlaylistFormSchema>;

const FormInput = createTypedFormInputs<PlaylistForm>();

function useFormState() {
  return useFormContext<PlaylistForm>();
}
//#endregion

//#region Track Cache
const CachedTracksContext = createContext<
  Record<string, MediaItem.DisplayTrack>
>({});
//#endregion

export type OnSubmitPlaylist = (
  data: PlaylistForm,
  changes: Partial<PlaylistForm>,
) => void | Promise<void>;

interface ModifyPlaylistSheetBaseProps {
  ref: SheetRef;
  _ctx?: Omit<PlaylistForm, "initArtwork"> & { id: string };
  onSubmit: OnSubmitPlaylist;
  footerAction?: React.JSX.Element;
}

export function ModifyPlaylistSheetBase(props: ModifyPlaylistSheetBaseProps) {
  const { t } = useTranslation();
  const { data: playlistNames } = useQuery({
    queryKey: q.playlist.ids(),
    queryFn: LocalMediaAdapter.playlist.ids,
  });
  const {
    isPending,
    isError,
    data: allTracks,
  } = useQuery({
    queryKey: q.track.all,
    queryFn: () => LocalMediaAdapter.track.all(),
  });

  // List of all tracks stored in database.
  const cachedTracksValue = useMemo(
    () => Object.fromEntries((allTracks ?? []).map((t) => [t.id, t])),
    [allTracks],
  );

  // List of playlist names that we cannot change to.
  const usedNames = useMemo(
    () => new Set([...(playlistNames ?? []), FavoritesPlaylistKey]),
    [playlistNames],
  );

  if (isPending || isError) return null;
  return (
    <CachedTracksContext value={cachedTracksValue}>
      <FormSheet
        ref={props.ref}
        label={t(`form.${props._ctx ? "edit" : "create"}`)}
        schema={PlaylistFormSchema}
        initData={{
          initArtwork: props._ctx?.artwork ?? null,
          name: props._ctx?.name ?? "",
          artwork: props._ctx?.artwork ?? null,
          trackIds: props._ctx?.trackIds ?? [],
        }}
        onSubmit={props.onSubmit}
        //? Validate uniqueness.
        onConstraints={({ name }) => {
          let isUnique = false;
          try {
            const sanitized = sanitizePlaylistName(name);
            isUnique =
              props._ctx?.name === sanitized || !usedNames.has(sanitized);
          } catch {}
          return isUnique;
        }}
        footer={props.footerAction}
        custom
      >
        <FormContents id={props._ctx?.id} />
      </FormSheet>
    </CachedTracksContext>
  );
}

//#region Form
const scopes = ["album", "folder", "track"] as const;

function FormContents({ id }: { id?: string }) {
  const { t } = useTranslation();
  const {
    data: { trackIds },
    setFields,
    isSubmitting,
  } = useFormState();
  const searchSheetRef = useSheetRef();

  const removeTrack = useCallback(
    (id: string) =>
      setFields((prev) => ({
        trackIds: prev.trackIds.filter((tId) => tId !== id),
      })),
    [setFields],
  );

  const reorderTrack = useCallback(
    (from: number, to: number) =>
      setFields((prev) => ({
        trackIds: moveArray(prev.trackIds, { from, to }),
      })),
    [setFields],
  );

  const handleResults = useMemo<Pick<SearchCallback, (typeof scopes)[number]>>(
    () => ({
      album: async ({ id, name }) => {
        const albumTrackIds = await LocalMediaAdapter.album.getTrackIds(id);
        setFields((prev) => ({
          trackIds: mergeStringArrays(prev.trackIds, albumTrackIds),
        }));
        toast(t("template.entryAdded", { name }));
      },
      folder: async ({ name, path }) => {
        const folderTrackIds = await LocalMediaAdapter.folder.getTrackIds(path);
        setFields((prev) => ({
          trackIds: mergeStringArrays(prev.trackIds, folderTrackIds),
        }));
        toast(t("template.entryAdded", { name }));
      },
      track: ({ id, name }) => {
        setFields((prev) => ({
          trackIds: prev.trackIds.filter((tId) => tId !== id).concat(id),
        }));
        toast(t("template.entryAdded", { name }));
      },
    }),
    [t, setFields],
  );

  return (
    <>
      <DBSearchSheet
        ref={searchSheetRef}
        scopes={scopes}
        resultActions={handleResults}
      />
      <DragList
        // @ts-expect-error - List is compatible.
        CustomList={SheetLegendList}
        pointerEvents={isSubmitting ? "none" : "auto"}
        estimatedItemSize={62}
        data={trackIds}
        keyExtractor={(tId) => tId}
        renderItem={(args) => (
          <RenderedItem
            {...args}
            isSubmitting={isSubmitting}
            onRemove={removeTrack}
          />
        )}
        onReordered={reorderTrack}
        extraData={{ isSubmitting }}
        ListHeaderComponent={
          <View className="gap-4">
            <View className="flex-row items-center gap-4">
              <FormInput.Image />
              <NameField id={id} />
            </View>
            <InputLabel
              label={t("term.tracks")}
              Trailing={
                <IconButton
                  icon="plus"
                  aria-label={t("template.entryAdd", { name: t("term.track") })}
                  onPress={() => searchSheetRef.current?.present()}
                  disabled={isSubmitting}
                />
              }
            />
          </View>
        }
        contentContainerClassName="pt-2"
      />
    </>
  );
}
//#endregion

//#region Name Field
function NameField({ id }: { id?: string }) {
  const { t } = useTranslation();
  const { label, secondaryLabel } = useTheme().colors;
  const { passedConstraints } = useFormState();

  const isFavoritesList = id === FavoritesPlaylistKey;
  const constraintColor = passedConstraints ? label : secondaryLabel;

  return (
    <View className="w-full shrink gap-1">
      <FormInput.Text
        label={t("feat.trackMetadata.extra.name")}
        field="name"
        enabled={!isFavoritesList}
      />
      <View className="shrink flex-row items-center gap-0.5">
        <Icon
          name={`circle-${passedConstraints ? "check" : "x"}`}
          size={20}
          color={constraintColor}
        />
        <TText
          textKey="form.validation.unique"
          size="footnote"
          color={constraintColor}
        />
      </View>
    </View>
  );
}
//#endregion

//#region Rendered Item
type RenderItemProps = DragListRenderItemInfo<string> & {
  isSubmitting: boolean;
  onRemove: (id: string) => void;
};

function RenderedItem({
  item: trackId,
  index,
  isSubmitting,
  onRemove,
}: RenderItemProps) {
  const { t } = useTranslation();
  const { secondaryBackground } = useTheme().colors;
  const { isActive, isDragging, onInitDrag } = useDragListState(index);
  const track = use(CachedTracksContext)[trackId];

  if (!track) {
    onRemove(trackId);
    return null;
  }

  return (
    <ImageListItem
      artwork={track.artwork}
      label={track.name}
      supporting={track.artists ? track.artists.join(", ") : "—"}
      onPress={() => {}}
      PreLeading={
        <IconButton
          icon="x"
          aria-label={t("template.entryRemove", { name: track.name })}
          onPress={() => onRemove(trackId)}
          disabled={isDragging}
        />
      }
      Trailing={
        <IconButton
          icon="grip-vertical"
          aria-label={t("template.entryMove", { name: track.name })}
          onPressIn={onInitDrag}
          disabled={isDragging && !isActive}
        />
      }
      asView
      style={isActive ? { backgroundColor: secondaryBackground } : {}}
      className={cn({ "opacity-25": isSubmitting })}
    />
  );
}
//#endregion

//#region Helpers
export function mergeStringArrays(base: string[], incoming: string[]) {
  const incomingSet = new Set(incoming);
  return base.filter((str) => !incomingSet.has(str)).concat(incoming);
}
//#endregion
