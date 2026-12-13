// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as v from "valibot";

import { clearAllQueries } from "~/lib/react-query";
import { createTypedFormInputs } from "~/_next/shared/modules/form/form-input";
import { FormSheet } from "~/_next/shared/modules/form/form-sheet";
import { Validator } from "~/_next/shared/modules/form/tokens";
import { Divider } from "~/_next/shared/ui/divider";
import { Hint } from "~/_next/shared/ui/hint";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";

import { wait } from "~/_next/shared/utils/promise";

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

const FormInput =
  createTypedFormInputs<v.InferOutput<typeof AlbumFormSchema>>();

export function EditAlbumSheet(props: {
  ref: SheetRef;
  name: string;
  artwork: string | null;
  artists: string[];
  isEP: boolean;
}) {
  const { t } = useTranslation();
  return (
    <FormSheet
      ref={props.ref}
      label={t("form.edit")}
      schema={AlbumFormSchema}
      initData={{
        initArtwork: props.artwork,
        name: props.name,
        artwork: props.artwork,
        artists: props.artists,
        isEP: props.isEP,
        year: null,
        genres: [],
      }}
      onSubmit={async (_, _changes) => {
        try {
          await wait(2000);
          clearAllQueries();
          props.ref.current?.dismiss();
        } catch (err) {
          toast.tError("err.flow.generic.title");
          throw err;
        }
      }}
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
