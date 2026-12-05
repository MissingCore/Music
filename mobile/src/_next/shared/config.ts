// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

interface SharedConfig {
  getImageUri: (str: string | null) => string | null;
  pickImage: () => Promise<string | undefined>;
}

/**
 * Configurations used by files in the `shared` folder which may have slightly
 * different implementations across projects.
 */
export let Config: SharedConfig = {
  getImageUri: (str) => str,
  pickImage: () => Promise.resolve(undefined),
};

/**
 * Set configs used by files in the `shared` folder.
 *
 * **Call in the app entry point.**
 */
export function setSharedConfig(configs: SharedConfig) {
  Config = configs;
}
