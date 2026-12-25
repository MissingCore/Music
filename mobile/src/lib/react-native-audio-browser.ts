// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { UpdateOptions } from "react-native-audio-browser";
import AudioBrowser from "react-native-audio-browser";

type AdditionalConfig = {
  continuePlaybackOnDismiss?: boolean;
};

const prevSetConfigs: AdditionalConfig = {};

/**
 * Whenever we use `AudioBrowser.updateOptions()`, we need to include all
 * the options (ie: we can't just change one key, leaving the rest the same).
 */
export function getAudioBrowserOptions(
  options?: AdditionalConfig,
): UpdateOptions {
  // Merge current & previous config changes when only some keys are specified.
  if (options) {
    for (const [field, value] of Object.entries(options)) {
      // @ts-expect-error - Typing of field-value pair is correct.
      prevSetConfigs[field] = value;
    }
  }
  const { continuePlaybackOnDismiss } = prevSetConfigs;

  return {
    android: {
      appKilledPlaybackBehavior: continuePlaybackOnDismiss
        ? "continue-playback"
        : "stop-playback-and-remove-notification",
      notificationButtons: {
        back: "skip-to-previous",
        forward: "skip-to-next",
        //? Disables "Jump Backward/Forward" buttons from showing up.
        overflow: [],
      },
    },
    capabilities: {
      stop: false,
      favorite: false,
      shuffleMode: false,
      repeatMode: false,
      playbackRate: false,
      //? Enable jump controls in case headphones support media controls
      //? for it. This is due to disabled capabilities causing Android to
      //? ignore those commands (ie: Media Notification, Headphone Controls).
      jumpBackward: true,
      jumpForward: true,
    },
    progressUpdateEventInterval: 1,
  };
}

const UNLOADED_STATES = ["none", "stopped"];

/** Checks to see if the AudioBrowser service is set up. */
export async function isAudioBrowserSetUp() {
  //? Since AudioBrowser can be set up headlessly, we need a new method
  //? to determine if it's interactable.
  try {
    return !UNLOADED_STATES.includes(AudioBrowser.getPlayback().state);
  } catch {
    return false;
  }
}
