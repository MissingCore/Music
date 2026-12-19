// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { getFileParts } from "../file";

describe("getFileParts", () => {
  const scheme = "file://";
  const directory = "/storage/emulated/0";
  const filename = "README";
  const basename = `${filename}.md`;

  test("splits a file URI into scheme, directory, basename, and filename", () => {
    const result = getFileParts(scheme + directory + "/" + basename);
    expect(result.scheme).toBe(scheme);
    expect(result.directory).toBe(directory);
    expect(result.basename).toBe(basename);
    expect(result.filename).toBe(filename);
  });

  test("returns undefined scheme for a schemeless URI", () => {
    const result = getFileParts(directory + "/" + basename);
    expect(result.scheme).toBe(undefined);
    expect(result.directory).toBe(directory);
    expect(result.basename).toBe(basename);
  });

  test("preserves the basename when there is no file extension", () => {
    const result = getFileParts(scheme + directory + "/" + filename);
    expect(result.basename).toBe(filename);
    expect(result.filename).toBe(filename);
  });

  test("preserves a dotfile basename", () => {
    const newFilename = ".gitignore";
    const result = getFileParts(scheme + directory + "/" + newFilename);
    expect(result.basename).toBe(newFilename);
    expect(result.filename).toBe(newFilename);
  });

  test("splits on final dot for multi-dot filename", () => {
    const newFilename = "archive.tar";
    const newBasename = `${newFilename}.gz`;
    const result = getFileParts(scheme + directory + "/" + newBasename);
    expect(result.basename).toBe(newBasename);
    expect(result.filename).toBe(newFilename);
  });

  test("handles spaces in URI", () => {
    const newDirectory = directory + "/More Media";
    const newFilename = "Some File";
    const newBasename = `${newFilename}.md`;
    const result = getFileParts(scheme + newDirectory + "/" + newBasename);
    expect(result.directory).toBe(newDirectory);
    expect(result.basename).toBe(newBasename);
    expect(result.filename).toBe(newFilename);
  });

  test("handles content:// scheme", () => {
    const newScheme = "content://";
    expect(getFileParts(newScheme + directory + "/" + basename).scheme).toBe(
      newScheme,
    );
  });

  test("handles root-level files", () => {
    const result = getFileParts(scheme + "/" + basename);
    expect(result.directory).toBe("/");
    expect(result.basename).toBe(basename);
    expect(result.filename).toBe(filename);
  });
});
