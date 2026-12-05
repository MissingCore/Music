// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

/* Polyfills */
import "intl-pluralrules";

import { extend } from "colord";
import harmoniesPlugin from "colord/plugins/harmonies";
import mixPlugin from "colord/plugins/mix";
import { registerRootComponent } from "expo";
import {
  registerWidgetConfigurationScreen,
  registerWidgetTaskHandler,
} from "react-native-android-widget";

import "./src/db"; //? Ensure DB is setup on app launch to maybe fix those weird issues reported by Sentry.
import App from "./src/App";
import { headlessAudioBrowserSetup } from "./src/modules/startup/audioBrowser";
import { widgetTaskHandler } from "./src/modules/widget/WidgetTaskHandler";
import { WidgetConfigurationScreen } from "./src/modules/widget/WidgetConfigurationScreen";

import { setSharedConfig } from "./src/_next/shared/config";
import { getImageUri, pickImage } from "./src/lib/file-system";

setSharedConfig({
  getImageUri,
  pickImage,
});

registerRootComponent(App);
(async () => {
  await headlessAudioBrowserSetup;
})();
registerWidgetTaskHandler(widgetTaskHandler);
registerWidgetConfigurationScreen(WidgetConfigurationScreen);

extend([harmoniesPlugin, mixPlugin]);
