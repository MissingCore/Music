// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

/** Split up URI to its parts. */
export function getFileParts(uri: string) {
  let scheme: string | undefined;
  let schemelessURI = uri;

  try {
    const { protocol } = new URL(uri);
    if (protocol) {
      scheme = `${protocol}//`;
      schemelessURI = uri.replace(scheme, "");
    }
  } catch {
    // A thrown error means the uri probably doesn't have a "scheme".
  }

  const basenameStart = schemelessURI.lastIndexOf("/");
  let directory = schemelessURI.slice(0, basenameStart);
  //? Handles situation where file is in root directory.
  if (directory === "") directory = "/";
  const basename = schemelessURI.slice(basenameStart + 1);

  const fileExtStart = basename.lastIndexOf(".");
  //? `<=0` allows us to handle dotfiles.
  const filename =
    fileExtStart <= 0 ? basename : basename.slice(0, fileExtStart);

  return { scheme, directory, basename, filename };
}

/** Easily join path components together to create a file. */
export function joinPaths(dirPath: string, relativeFilePath: string) {
  // Ensure `dirPath` starts with `file:///` and ends with a trailing slash.
  let urlStart = dirPath;
  if (dirPath.startsWith("/")) urlStart = urlStart.slice(1);
  if (!dirPath.endsWith("/")) urlStart += "/";
  if (!urlStart.startsWith("file:///")) urlStart = `file:///${urlStart}`;
  // We expect `relativeFilePath` to not start with a leading slash.
  const baseUrl = new URL(getSafeUri(relativeFilePath), getSafeUri(urlStart));
  // Undo any encoding caused when passing `path` with encodeable components.
  return decodeURIComponent(baseUrl.toString());
}

/** Returns a string that safely handles special characters such as "%", "?", and "#". */
export function getSafeUri(uri: string) {
  // It's important to replace the "%" first as if we put it later on, it'll
  // break the decoding for "?" & "#".
  return uri
    .replaceAll("%", "%25")
    .replaceAll("?", "%3F")
    .replaceAll("#", "%23")
    .replaceAll("[", "%5B")
    .replaceAll("]", "%5D");
}
