// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import * as v from "valibot";

import { playbackStore } from "~/stores/Playback/store";
import { Resynchronize } from "~/stores/Playback/actions";

import { clearAllQueries } from "~/lib/react-query";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { createTypedFormInputs } from "~/_next/shared/modules/form/form-input";
import { FormSheet } from "~/_next/shared/modules/form/form-sheet";
import { Validator } from "~/_next/shared/modules/form/tokens";
import { Hint } from "~/_next/shared/ui/hint";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";

const ArtistFormSchema = v.object({
  // Context
  initArtwork: Validator.NullableString,
  // Actual Fields
  name: Validator.NonEmptyString,
  artwork: Validator.NullableString,
});

type ArtistForm = v.InferOutput<typeof ArtistFormSchema>;

const FormInput = createTypedFormInputs<ArtistForm>();

export function EditArtistSheet(props: {
  ref: SheetRef;
  _ctx: Omit<ArtistForm, "initArtwork"> & { id: string };
}) {
  const { t } = useTranslation();
  const navigation = useNavigation("Artist");
  return (
    <FormSheet
      ref={props.ref}
      label={t("form.edit")}
      schema={ArtistFormSchema}
      initData={{
        initArtwork: props._ctx.artwork,
        name: props._ctx.name,
        artwork: props._ctx.artwork,
      }}
      onSubmit={async (_, changes) => {
        try {
          await LocalMediaAdapter.artist.update(props._ctx.id, changes);

          clearAllQueries();
          props.ref.current?.dismiss();
          if (changes.name) {
            await Resynchronize.onRename({
              oldSource: { type: "artist", id: props._ctx.id },
              newSource: { type: "artist", id: changes.name },
            });
            const { activeTrack } = playbackStore.getState();
            if (activeTrack)
              await Resynchronize.onActiveTrack({
                type: "track",
                id: activeTrack.id,
              });

            navigation.setParams({ id: changes.name });
          }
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
      <Hint hint={t("feat.trackMetadata.extra.onlyTracks")} />
    </FormSheet>
  );
}
