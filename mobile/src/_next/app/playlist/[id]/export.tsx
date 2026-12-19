// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { toast } from "@missingcore/ui/toast";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { mutateGuard } from "~/lib/react-query";
import { exportPlaylistAsM3U } from "~/_next/features/exports/M3U";
import { TextButton } from "~/_next/shared/ui/button/text-button";
import type { SheetRef } from "~/_next/shared/ui/overlay/sheet";
import { ScrollableSheet, SheetFooter } from "~/_next/shared/ui/overlay/sheet";
import { SelectionList } from "~/_next/shared/ui/selection";

type ExportType = "relative" | "absolute";

export function ExportPlaylistSheet(props: { ref: SheetRef; id: string }) {
  const { t } = useTranslation();
  const exportPlaylist = useMutation({
    mutationFn: (method: ExportType) =>
      exportPlaylistAsM3U(props.id, method === "absolute"),
    onSuccess: () => toast.t("feat.backup.extra.exportSuccess"),
    onError: (err) => toast.error(err.message),
  });
  const [exportType, setExportType] = useState<ExportType>("absolute");

  return (
    <ScrollableSheet
      ref={props.ref}
      footer={
        <SheetFooter className="p-2 pt-0">
          <TextButton
            label={t("feat.playlist.extra.m3uExport")}
            onPress={() => mutateGuard(exportPlaylist, exportType)}
            disabled={exportPlaylist.isPending}
            filled
            color="label"
            textColor="background"
          />
        </SheetFooter>
      }
    >
      <SelectionList
        type="radio"
        options={[
          { label: t("feat.playlist.extra.absolute"), value: "absolute" },
          { label: t("feat.playlist.extra.relative"), value: "relative" },
        ]}
        selected={exportType}
        onSelect={setExportType}
      />
    </ScrollableSheet>
  );
}
//#endregion
