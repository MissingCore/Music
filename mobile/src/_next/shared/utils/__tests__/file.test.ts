// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getFileParts, getFileURI, joinPaths } from "../file";

describe("getFileParts", () => {
  const scheme = "file";
  const schemePrefix = `${scheme}://`;
  const directory = "/storage/emulated/0";
  const filename = "README";
  const basename = `${filename}.md`;
  const path = `${directory}/${basename}`;
  const commonParts = { path, directory, basename, filename };

  test.each([
    {
      description: "file URI",
      uri: `${schemePrefix}${path}`,
      expected: { scheme, authority: "", ...commonParts },
    },
    {
      description: "file URI with authority",
      uri: `${schemePrefix}localhost${path}`,
      expected: { scheme, authority: "localhost", ...commonParts },
    },
    {
      description: "content URI",
      uri: `content://media${path}`,
      expected: { scheme: "content", authority: "media", ...commonParts },
    },
  ])("splits $description", ({ uri, expected }) => {
    expect(getFileParts(uri)).toEqual(expected);
  });

  test.each([
    { input: path, directory, basename, filename },
    { input: `/${basename}`, directory: "/", basename, filename },
    {
      input: "song.mp3",
      directory: "",
      basename: "song.mp3",
      filename: "song",
    },
    {
      input: "Music/song.mp3",
      directory: "Music",
      basename: "song.mp3",
      filename: "song",
    },
    {
      input: "../song.mp3",
      directory: "..",
      basename: "song.mp3",
      filename: "song",
    },
  ])("splits path $input", ({ input, directory, basename, filename }) => {
    expect(getFileParts(input)).toMatchObject({
      scheme: undefined,
      authority: undefined,
      path: input,
      directory,
      basename,
      filename,
    });
  });

  test.each([
    { basename: "README", filename: "README" },
    { basename: ".gitignore", filename: ".gitignore" },
    { basename: "archive.tar.gz", filename: "archive.tar" },
  ])("extracts filename from $basename", ({ basename, filename }) => {
    expect(
      getFileParts(`${schemePrefix}${directory}/${basename}`),
    ).toMatchObject({ basename, filename });
  });

  test.each([
    {
      path: `${directory}/More Media/Some File.md`,
      directory: `${directory}/More Media`,
      basename: "Some File.md",
      filename: "Some File",
    },
    {
      path: `${directory}/100% Hits/AC#DC/My Song #1%.mp3`,
      directory: `${directory}/100% Hits/AC#DC`,
      basename: "My Song #1%.mp3",
      filename: "My Song #1%",
    },
  ])("preserves raw characters in $basename", ({ path, ...expected }) => {
    expect(getFileParts(`${schemePrefix}${path}`)).toMatchObject({
      path,
      ...expected,
    });
  });
});

describe("getFileURI", () => {
  test.each([
    {
      path: "/storage/emulated/0/Music",
      uri: "file:///storage/emulated/0/Music",
    },
    {
      path: "storage/emulated/0/Music",
      uri: "file:///storage/emulated/0/Music",
    },
  ])("converts $path to a file URI", ({ path, uri }) => {
    expect(getFileURI(path)).toBe(uri);
  });
});

describe("joinPaths", () => {
  test("joins a directory and relative file path", () => {
    const resolved = "file:///storage/emulated/0/Music/song.mp3";
    expect(joinPaths("/storage/emulated/0", "Music/song.mp3")).toBe(resolved);
    expect(joinPaths("/storage/emulated/0", "./Music/song.mp3")).toBe(resolved);
  });

  test("remove leading slash if relative path starts with one", () => {
    expect(joinPaths("/storage/emulated/0", "/Music/song.mp3")).toBe(
      "file:///storage/emulated/0/Music/song.mp3",
    );
  });

  test("adds a trailing slash when the directory does not have one", () => {
    expect(joinPaths("/storage/emulated/0", "song.mp3")).toBe(
      "file:///storage/emulated/0/song.mp3",
    );
  });

  test("preserves an existing file URI and trailing slash", () => {
    expect(joinPaths("file:///storage/emulated/0/", "Music/song.mp3")).toBe(
      "file:///storage/emulated/0/Music/song.mp3",
    );
  });

  test("adds file scheme to a directory that is missing it", () => {
    expect(joinPaths("storage/emulated/0", "song.mp3")).toBe(
      "file:///storage/emulated/0/song.mp3",
    );
  });

  test("handles nested relative paths", () => {
    expect(joinPaths("/storage/emulated/0", "Artist/Album/song.mp3")).toBe(
      "file:///storage/emulated/0/Artist/Album/song.mp3",
    );
  });

  test("resolves parent directory segments", () => {
    expect(joinPaths("/storage/emulated/0/Music", "../song.mp3")).toBe(
      "file:///storage/emulated/0/song.mp3",
    );
  });

  test("decodes URI components from spaces and unicode", () => {
    expect(joinPaths("/storage/emulated/0", "More Media/sóng.mp3")).toBe(
      "file:///storage/emulated/0/More Media/sóng.mp3",
    );
  });

  test("preserves %, #, and spaces in raw strings", () => {
    expect(
      joinPaths("/storage/100% Media/AC#DC", "More Media/song #1%.mp3"),
    ).toBe("file:///storage/100% Media/AC#DC/More Media/song #1%.mp3");
  });
});
