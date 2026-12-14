// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as v from "valibot";

import { Resynchronize } from "~/stores/Playback/actions";

import { clearAllQueries } from "~/lib/react-query";
import { AppCleanUp } from "~/modules/startup/scanning/core/cleanup";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { createTypedFormInputs } from "~/_next/shared/modules/form/form-input";
import { FormSheet } from "~/_next/shared/modules/form/form-sheet";
import { Validator } from "~/_next/shared/modules/form/tokens";
import { Divider } from "~/_next/shared/ui/divider";
import { Hint } from "~/_next/shared/ui/hint";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";

const AlbumFormSchema = v.object({
  // Context
  initArtwork: Validator.NullableString,
  // Actual Fields
  name: Validator.NonEmptyString,
  artwork: Validator.NullableString,
  artists: v.pipe(v.array(Validator.NonEmptyString), v.minLength(1)),
  isEP: v.boolean(),
  // Fields applied to current tracks:
  year: Validator.NullableRealNumber,
  genres: v.array(Validator.NonEmptyString),
});

type AlbumForm = v.InferOutput<typeof AlbumFormSchema>;

const FormInput = createTypedFormInputs<AlbumForm>();

export function EditAlbumSheet(props: {
  ref: SheetRef;
  _ctx: Omit<AlbumForm, "initArtwork" | "year" | "genres"> & { id: string };
}) {
  const { t } = useTranslation();
  const navigation = useNavigation("Album");
  return (
    <FormSheet
      ref={props.ref}
      label={t("form.edit")}
      schema={AlbumFormSchema}
      initData={{
        initArtwork: props._ctx.artwork,
        name: props._ctx.name,
        artwork: props._ctx.artwork,
        artists: props._ctx.artists,
        isEP: props._ctx.isEP,
        year: null,
        genres: [],
      }}
      onSubmit={async (_, changes) => {
        try {
          const newAlbumId = await LocalMediaAdapter.album.update(
            props._ctx.id,
            changes,
          );

          clearAllQueries();
          props.ref.current?.dismiss();
          if (newAlbumId) navigation.setParams({ id: newAlbumId });

          await Resynchronize.onActiveTrack({
            type: "album",
            id: props._ctx.id,
          });
          await AppCleanUp.media();
        } catch (err) {
          toast.tError("err.flow.generic.title");
          throw err;
        }
      }}
      //? Prevent duplicates.
      onConstraints={({ artists, genres }) =>
        artists.length === new Set(artists.map((a) => a.trim())).size &&
        genres.length === new Set(genres.map((g) => g.trim())).size
      }
    >
      <View className="flex-row items-center gap-4">
        <FormInput.Image />
        <FormInput.Text
          label={t("feat.trackMetadata.extra.name")}
          field="name"
        />
      </View>
      <FormInput.Array label={t("term.artists")} field="artists" />
      <FormInput.Switch label="isEP" field="isEP" />
      <Divider />
      <Hint hint={t("feat.trackMetadata.extra.overrideFields")} />
      <FormInput.Numeric
        label={t("feat.trackMetadata.extra.year")}
        field="year"
      />
      <FormInput.Array label={t("term.genres")} field="genres" />
    </FormSheet>
  );
}
