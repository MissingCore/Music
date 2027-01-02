// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import {
  MetadataPresets,
  getMetadata,
} from "@missingcore/react-native-metadata-retriever";
import { toast } from "@missingcore/ui/toast";
import type { StaticScreenProps } from "@react-navigation/native";
import { eq } from "drizzle-orm";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as v from "valibot";

import { db } from "~/db";
import { tracksToArtists, tracksToGenres } from "~/db/schema";

import { Icon } from "~/resources/icons";
import { upsertAlbums } from "~/data/album/api";
import type { AlbumSummary } from "~/data/album/types";
import { ALBUM_ARTIST_FALLBACK, AlbumArtistsKey } from "~/data/album/utils";
import { createArtists } from "~/data/artist/api";
import { createGenres } from "~/data/genre/api";
import { updateTrack } from "~/data/track/api";
import { useTrack, useTrackGenres } from "~/data/track/queries";
import { Resynchronize } from "~/stores/Playback/actions";
import { preferenceStore, usePreferenceStore } from "~/stores/Preference/store";
import { getArtworkHash } from "~/modules/startup/scanning/core/artwork";
import { AppCleanUp } from "~/modules/startup/scanning/core/cleanup";

import { useFloatingContent } from "~/navigation/hooks/useFloatingContent";
import { router } from "~/navigation/utils/router";
import { PagePlaceholder } from "~/navigation/components/Placeholder";
import { AddAlbumSheet } from "./sheets/AddAlbumSheet";

import { clearAllQueries } from "~/lib/react-query";
import { removeFileExtension, splitOn } from "~/utils/string";
import { KeyboardAwareScrollView } from "~/components/Base/ScrollView";
import { IconButton } from "~/components/Form/Button/Icon";
import { TextInput } from "~/components/Form/Input";
import { useSheetRef } from "~/components/Sheet/useSheetRef";
import { StyledText } from "~/components/Typography/StyledText";
import { FormSchema } from "~/modules/form/utils";
import {
  FABWorkflow,
  FormStateProvider,
  useFormStateContext,
} from "~/modules/form/FormState";
import {
  ArrayFormInputImpl,
  FormInputImpl,
  InputLabel,
} from "~/modules/form/FormState/FormInput";

type Props = StaticScreenProps<{ id: string }>;

export default function ModifyTrack({
  route: {
    params: { id },
  },
}: Props) {
  const trackQuery = useTrack(id);
  const trackGenresQuery = useTrackGenres(id);
  const delimiters = usePreferenceStore((s) => s.separators);
  const albumArtistFallback = usePreferenceStore(
    (s) => s.albumArtistFallbackToArtist,
  );
  const { offset, floatingContentProps } = useFloatingContent();

  if (
    trackQuery.isPending ||
    trackQuery.isRefetching ||
    trackQuery.error ||
    trackGenresQuery.isPending ||
    trackGenresQuery.isRefetching ||
    trackGenresQuery.error
  ) {
    return (
      <PagePlaceholder
        isPending={
          trackQuery.isPending ||
          trackQuery.isRefetching ||
          trackGenresQuery.isPending ||
          trackGenresQuery.isRefetching
        }
      />
    );
  }

  return (
    <FormStateProvider
      schema={TrackMetadataSchema}
      initData={{
        id: trackQuery.data.id,
        uri: trackQuery.data.uri,
        name: trackQuery.data.name,
        artists: trackQuery.data.artists ?? [],
        album: trackQuery.data.albumName ?? null,
        albumArtists: trackQuery.data.albumArtistsKey
          ? AlbumArtistsKey.deconstruct(trackQuery.data.albumArtistsKey)
          : [],
        year: trackQuery.data.year,
        disc: trackQuery.data.disc,
        track: trackQuery.data.track,
        genres: trackGenresQuery.data ?? [],
      }}
      onSubmit={onEditTrack}
      onConstraints={({ artists, albumArtists, genres }) =>
        artists.length ===
          new Set(artists.map((artist) => artist.trim())).size &&
        albumArtists.length ===
          new Set(albumArtists.map((artist) => artist.trim())).size &&
        genres.length === new Set(genres.map((genre) => genre.trim())).size
      }
    >
      <MetadataForm bottomOffset={offset} />
      <FABWorkflow
        label="form.reset"
        action={async ({ setFields }) => {
          try {
            const trackMetadata = await getMetadata(trackQuery.data.uri, [
              ...MetadataPresets.standard,
              "discNumber",
              "genre",
            ]);

            const trimmedArtistName = trackMetadata.artist?.trim() || null;

            const trimmedAlbumTitle = trackMetadata.albumTitle?.trim() || null;
            let trimmedAlbumArtist = trackMetadata.albumArtist?.trim() || null;
            if (trimmedAlbumTitle && !trimmedAlbumArtist) {
              trimmedAlbumArtist = albumArtistFallback
                ? trimmedArtistName
                : ALBUM_ARTIST_FALLBACK;
            }

            setFields({
              //? Fallback to file name.
              name:
                trackMetadata.title ??
                removeFileExtension(trackQuery.data.uri.split("/").at(-1)!),
              artists: trimmedArtistName
                ? splitOn(trimmedArtistName, delimiters)
                : [],
              album: trimmedAlbumTitle,
              albumArtists: trimmedAlbumArtist
                ? splitOn(trimmedAlbumArtist, delimiters)
                : [],
              year: trackMetadata.year,
              disc: trackMetadata.discNumber,
              track: trackMetadata.trackNumber,
              genres: trackMetadata.genre
                ? splitOn(trackMetadata.genre, delimiters)
                : [],
            });
          } catch {}
        }}
        danger
        floatingContentProps={floatingContentProps}
      />
    </FormStateProvider>
  );
}

//#region Metadata Form
const FormInput = FormInputImpl<TrackMetadata>();
const ArrayFormInput = ArrayFormInputImpl<TrackMetadata>();

function MetadataForm({ bottomOffset }: { bottomOffset: number }) {
  const { t } = useTranslation();
  const { data, setFields, isSubmitting } = useFormState();
  const addAlbumSheetRef = useSheetRef();

  const onSelectAlbum = useCallback(
    (selectedAlbum: AlbumSummary) => {
      setFields({
        album: selectedAlbum.name,
        albumArtists: AlbumArtistsKey.deconstruct(selectedAlbum.artistsKey),
        year: selectedAlbum.maxYear,
      });
      addAlbumSheetRef.current?.dismiss();
    },
    [addAlbumSheetRef, setFields],
  );

  return (
    <>
      <AddAlbumSheet ref={addAlbumSheetRef} onSelect={onSelectAlbum} />
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: bottomOffset }}
        contentContainerClassName="gap-4 p-4"
      >
        <View className="flex-row gap-2 rounded-md bg-surfaceContainerLowest p-4 pl-2">
          <Icon name="info" size={20} color="onSurfaceVariant" />
          <StyledText dim className="shrink grow text-sm">
            {t("feat.trackMetadata.description.line1")}
            {"\n\n"}
            {t("feat.trackMetadata.description.line2")}
          </StyledText>
        </View>

        <FormInput label="feat.trackMetadata.extra.name" field="name" />
        <ArrayFormInput label="term.artists" field="artists" />
        <View className="flex-1">
          <InputLabel
            label="term.album"
            Trailing={
              <IconButton
                icon="color-wand"
                accessibilityLabel={t("template.entryAdd", {
                  name: t("term.album"),
                })}
                onPress={() => addAlbumSheetRef.current?.present()}
                disabled={isSubmitting}
                size="xs"
              />
            }
          />
          <TextInput
            editable={!isSubmitting}
            value={data.album || ""}
            onChangeText={(text) => setFields({ album: text })}
            className="w-full rounded-sm border border-outline p-2"
          />
        </View>
        <ArrayFormInput
          label="feat.trackMetadata.extra.albumArtists"
          field="albumArtists"
        />
        <View className="flex-row items-end gap-4">
          <FormInput
            label="feat.trackMetadata.extra.disc"
            field="disc"
            numeric
          />
          <FormInput
            label="feat.trackMetadata.extra.trackNumber"
            field="track"
            numeric
          />
        </View>
        <FormInput label="feat.trackMetadata.extra.year" field="year" numeric />
        <ArrayFormInput label="term.genres" field="genres" />
      </KeyboardAwareScrollView>
    </>
  );
}
//#endregion

//#region Schema
const TrackMetadataSchema = v.object({
  // Additional context:
  id: v.string(),
  uri: v.string(),
  // Actual form fields:
  name: FormSchema.NonEmptyString,
  artists: v.array(FormSchema.NonEmptyString),
  album: FormSchema.NullableString,
  albumArtists: v.array(FormSchema.NonEmptyString),
  year: FormSchema.NullableRealNumber,
  disc: FormSchema.NullableRealNumber,
  track: FormSchema.NullableRealNumber,
  genres: v.array(FormSchema.NonEmptyString),
});

type TrackMetadata = v.InferOutput<typeof TrackMetadataSchema>;

function useFormState() {
  return useFormStateContext<TrackMetadata>();
}
//#endregion

//#region Submit Handler
async function onEditTrack(data: TrackMetadata) {
  try {
    const { id, uri, album, albumArtists, artists, genres, ...trackBase } =
      data;

    const updatedTrack = {
      ...trackBase,
      embeddedArtwork: null as string | null,
      modificationTime: Date.now(),
      editedMetadata: Date.now(),
    };
    const updatedAlbum = {
      name: album,
      artistsKey: AlbumArtistsKey.from(albumArtists),
    };

    // Add new artists & genres to the database.
    await Promise.allSettled([
      ...artists.map((name) => createArtists([{ name }])),
      ...albumArtists.map((name) => createArtists([{ name }])),
      ...genres.map((name) => createGenres([{ name }])),
    ]);

    const prevHashedImages = await db.query.hashedImages.findMany();
    const { artworkHash } = await getArtworkHash(
      uri,
      new Set(prevHashedImages.map((h) => h.hash)),
    );

    // Add new album to the database.
    let albumId: string | null = null;
    if (updatedAlbum.name && updatedAlbum.artistsKey) {
      const [newAlbum] = await upsertAlbums([
        {
          name: updatedAlbum.name,
          artistsKey: updatedAlbum.artistsKey,
          embeddedArtwork: artworkHash,
        },
      ]);
      if (newAlbum) albumId = newAlbum.id;
    }
    if (!albumId || !preferenceStore.getState().optimizedImageSave) {
      updatedTrack.embeddedArtwork = artworkHash;
    }

    // Replace old artist relations.
    await db.delete(tracksToArtists).where(eq(tracksToArtists.trackId, id));
    if (artists.length > 0) {
      await db
        .insert(tracksToArtists)
        .values(artists.map((artistName) => ({ trackId: id, artistName })));
    }

    // Replace old genre relations.
    await db.delete(tracksToGenres).where(eq(tracksToGenres.trackId, id));
    if (genres.length > 0) {
      await db
        .insert(tracksToGenres)
        .values(genres.map((genreName) => ({ trackId: id, genreName })));
    }

    await updateTrack(id, { ...updatedTrack, albumId });

    // Revalidate `activeTrack` in Playback store if needed.
    await Resynchronize.onActiveTrack({ type: "track", id });
    await AppCleanUp.images();
    await AppCleanUp.media();
    clearAllQueries();
    router.back();
  } catch {
    toast.tError("err.flow.generic.title");
  }
}
//#endregion
