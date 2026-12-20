// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { EdgeFadeViewProps } from "react-native-edge-fade";
import { EdgeFadeView as RawEdgeFadeView } from "react-native-edge-fade";
import { withUniwind } from "uniwind";

const WrappedEdgeFadeView = withUniwind(RawEdgeFadeView);

export function EdgeFadeView(props: EdgeFadeViewProps) {
  return <WrappedEdgeFadeView {...props} curve={props.curve ?? "smoother"} />;
}
