// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getActualPath } from "@missingcore/react-native-actual-path";
import { inArray } from "drizzle-orm";
import { Paths } from "expo-file-system";
import { t } from "i18next";

import { db } from "~/db";
import { tracks } from "~/db/schema";

import { pickDirectory, pickFile } from "~/lib/file-system";
import { LocalMediaAdapter } from "~/_next/data/local-media";
import { getFileParts, joinPaths } from "~/_next/shared/utils/file";

//#region Import
export async function readM3UPlaylist() {
  const m3uFile = await pickFile(["audio/x-mpegurl", "application/x-mpegURL"]);

  let fileLocation = await getActualPath(m3uFile.contentUri);
  //! One of the versions between Android 11 & 15 breaks `getActualPath` for
  //! files in the "Download"  directory. We'll "guess" it for those situations.
  if (
    m3uFile.contentUri.includes("Download") &&
    !fileLocation?.includes("Download")
  ) {
    fileLocation = `/storage/emulated/0/Download${decodeURIComponent(m3uFile.contentUri.split("Download").slice(1).join("Download"))}`;
  }
  if (!fileLocation) throw new Error(t("err.flow.generic.title"));

  const { directory, filename } = getFileParts(fileLocation);

  // List of "file names" in the playlist.
  const trackPaths = (await m3uFile.text())
    .split(/\r?\n/)
    .filter((line) => !!line && !line.startsWith("#"))
    .map((line) => line.replace(/\\/g, "/"));
  if (trackPaths.length === 0) throw new Error(t("err.msg.noContent"));

  // Determine "strategy" (absolute or relative paths) based off of first result.
  const firstPath = trackPaths[0]!;
  let strategy: "absolute" | "relative" | "unmodified" = "relative";
  const slashStart = firstPath.at(0) === "/";
  if (firstPath.startsWith("file:///")) strategy = "unmodified";
  else {
    const testUri = `file://${slashStart ? "" : "/"}${firstPath}`;
    const track = await db.query.tracks.findFirst({
      where: (fields, { eq }) => eq(fields.uri, testUri),
    });
    if (track) strategy = "absolute";
  }

  // Get uris so we can search our database.
  const trackUris = Array.from(
    new Set(
      strategy === "absolute"
        ? trackPaths.map((path) => `file://${slashStart ? "" : "/"}${path}`)
        : strategy === "relative"
          ? trackPaths.map((path) => joinPaths(directory, path))
          : trackPaths,
    ),
  );

  const foundTracksMap = Object.fromEntries(
    (await LocalMediaAdapter.track.all([inArray(tracks.uri, trackUris)])).map(
      (t) => [t.uri, t],
    ),
  );

  return {
    name: filename,
    tracks: trackUris.map((uri) => foundTracksMap[uri]).filter((t) => !!t),
  };
}
//#endregion

//#region Export
export async function exportPlaylistAsM3U(id: string, absolute?: boolean) {
  const playlist = await LocalMediaAdapter.playlist.get(id);

  // User selects location to put M3U file.
  const dir = await pickDirectory();
  // Create a new file in specified directory & write contents.
  const m3uFile = dir.createFile(
    playlist.name,
    "application/x-mpegURL", // For specifically `.m3u8`
  );

  // Get readable `file://` location from SAF uri.
  const fileLocation = await getActualPath(m3uFile.contentUri);
  if (!fileLocation) throw new Error(t("err.flow.generic.title"));
  const { directory } = getFileParts(fileLocation);

  // Get the absolute or relative paths.
  const filePaths = playlist.tracks.map((t) => {
    const uri = t.uri.slice(7); // Remove the `file://` at the front.
    return absolute ? uri : Paths.relative(directory, uri);
  });

  const fileContent = ["#EXTM3U"];
  // Generate content structure for file.
  //  - https://en.wikipedia.org/wiki/M3U#Extended_M3U
  playlist.tracks.forEach(({ name, duration, artists }, idx) => {
    let extInf = `#EXTINF:${Math.round(duration)},`;
    if (artists) extInf += `${artists.join(" & ")} - `;
    fileContent.push(`${extInf}${name}`);
    fileContent.push(filePaths[idx]!);
  });
  fileContent.push(""); // Add an empty line at the end of the file.

  // Write to file.
  await m3uFile.write(fileContent.join("\r\n"));
}
//#endregion
