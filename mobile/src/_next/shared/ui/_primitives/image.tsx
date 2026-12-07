// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { Image as ExpoImage } from "expo-image";
import { withUniwind } from "uniwind";

const WrappedImage = withUniwind(ExpoImage);

export type ImageProps = React.ComponentProps<typeof WrappedImage>;

export function Image(props: ImageProps) {
  return <WrappedImage {...props} />;
}
