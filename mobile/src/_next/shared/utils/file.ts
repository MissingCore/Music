// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

export type FileParts = {
  scheme: string | undefined;
  authority: string | undefined;
  path: string;
  directory: string;
  basename: string;
  filename: string;
};

/** Split a `file://` or `content://` URI into its parts. */
export function getFileParts(uri: string): FileParts {
  //? `scheme` is everything before the `://`.
  const schemeMatch = uri.match(/^([a-z][a-z\d+.-]*):\/\//i);
  const scheme = schemeMatch?.[1];

  //? `authority` everything before the first `/` (can be empty - for
  //? example, `file://` uris).
  let authority: string | undefined;
  let path = uri;
  if (schemeMatch) {
    const uriWithoutScheme = uri.slice(schemeMatch[0].length);
    const pathStart = uriWithoutScheme.indexOf("/");
    authority =
      pathStart === -1
        ? uriWithoutScheme
        : uriWithoutScheme.slice(0, pathStart);
    path = pathStart === -1 ? "" : uriWithoutScheme.slice(pathStart);
  }

  //? `basename` is everything after the last `/`.
  const basenameStart = path.lastIndexOf("/");
  let directory = path.slice(0, basenameStart) || "/";
  if (basenameStart === -1) directory = "";
  const basename = path.slice(basenameStart + 1);

  const fileExtStart = basename.lastIndexOf(".");
  //? `<=0` allows us to handle dotfiles.
  const filename =
    fileExtStart <= 0 ? basename : basename.slice(0, fileExtStart);

  return { scheme, authority, path, directory, basename, filename };
}

/** Convert a path without an authority into a `file://` URI. */
export function getFileURI(path: string): string {
  return `file://${path.startsWith("/") ? path : `/${path}`}`;
}

/** Easily join path components together to create a file. */
export function joinPaths(dirPath: string, relativeFilePath: string) {
  // Ensure `dirPath` starts with `file:///` and ends with a trailing slash.
  let urlBase = dirPath;
  if (dirPath.startsWith("/")) urlBase = urlBase.slice(1);
  if (!dirPath.endsWith("/")) urlBase += "/";
  if (!urlBase.startsWith("file:///")) urlBase = `file:///${urlBase}`;
  // Ensure `relativeFilePath` doesn't start with a leading `/`.
  let relativeRef = relativeFilePath;
  if (relativeFilePath.startsWith("/")) relativeRef = relativeFilePath.slice(1);

  const baseUrl = new URL(getSafeUri(relativeRef), getSafeUri(urlBase));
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
