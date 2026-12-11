// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import type { WidgetConfigurationScreenProps } from "react-native-android-widget";

import { ListLayout } from "~/navigation/layouts/ListLayout";
import { MinimumAppProvider } from "~/navigation/providers/AppProvider";

import { isAudioBrowserSetUp } from "~/lib/react-native-audio-browser";
import { SwitchInput } from "~/components/Form/Switch";
import { ModalActions } from "~/components/Modal";
import { SheetLabelAction } from "~/components/Sheet/SheetLabelAction";
import { AccentText } from "~/components/Typography/AccentText";
import { ColorPickerInput } from "~/modules/customization/theme/components/ColorPickerInput";
import { DEFAULT_WIDGET_CONFIG, CUSTOMIZABLE_COLORS } from "./constants/Config";
import { nameToWidget } from "./impl";
import type {
  CustomizableWidgetName,
  WidgetConfig,
  WidgetConfigColors,
  WidgetName,
} from "./types";
import { getWidgetData } from "./utils";
import { applyConfigToWidget, getWidgetConfigKey } from "./utils/customize";
import { getWidgetConfig, updateWidgetConfig } from "./utils/customize.core";

export function WidgetConfigurationScreen(
  props: WidgetConfigurationScreenProps,
) {
  return (
    <MinimumAppProvider>
      <WidgetConfigurationScreenPropsImpl {...props} />
    </MinimumAppProvider>
  );
}

function WidgetConfigurationScreenPropsImpl({
  widgetInfo,
  setResult,
  renderWidget,
}: WidgetConfigurationScreenProps) {
  const widgetKey = getWidgetConfigKey(widgetInfo);
  const customizableColors =
    widgetInfo.widgetName === "ArtworkPlayer"
      ? []
      : CUSTOMIZABLE_COLORS[widgetInfo.widgetName as CustomizableWidgetName];

  const onSubmit = useCallback(
    async (newConfig: WidgetConfig) => {
      try {
        await updateWidgetConfig(widgetKey, newConfig);

        // Ensure customizations are applied to newly created widget.
        const widgetData = { ...widgetInfo, ...getWidgetData() };
        const shouldOpen = !(await isAudioBrowserSetUp());

        const Widget = nameToWidget[widgetInfo.widgetName as WidgetName];
        renderWidget(
          applyConfigToWidget(newConfig, (config) => (
            <Widget {...widgetData} config={config} openApp={shouldOpen} />
          )),
        );
      } catch (err) {
        console.log(err);
      }
      setResult("ok");
    },
    [widgetInfo, setResult, renderWidget, widgetKey],
  );

  const onCancel = useCallback(() => {
    setResult("cancel");
  }, [setResult]);

  return (
    <ListLayout contentContainerClassName="pt-safe-offset-16 pb-safe-offset-4">
      <AccentText>Customize Widget</AccentText>

      <WidgetConfigForm
        widgetKey={widgetKey}
        colorRoles={customizableColors}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </ListLayout>
  );
}

function WidgetConfigForm(props: {
  widgetKey: string;
  colorRoles: WidgetConfigColors[];
  onSubmit: (config: WidgetConfig) => void;
  onCancel: () => void;
}) {
  const [data, setData] = useState<WidgetConfig>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getWidgetConfig(props.widgetKey)
      .then(setData)
      .catch(() => setData({ ...DEFAULT_WIDGET_CONFIG }));
  }, [props.widgetKey]);

  if (data === undefined) return null;
  return (
    <>
      <SheetLabelAction
        label="Transparent"
        Trailing={
          <SwitchInput
            enabled={data.transparent}
            onPress={() =>
              setData((_prev) => {
                const prev = _prev as WidgetConfig;
                return { ...prev, transparent: !prev.transparent };
              })
            }
            disabled={isSubmitting}
          />
        }
      />

      <View className="gap-2">
        {props.colorRoles.map((role) => (
          <ColorPickerInput
            key={role}
            label={role}
            value={data[role]}
            onUpdateValue={(color) =>
              setData((_prev) => {
                const prev = _prev as WidgetConfig;
                return { ...prev, [role]: color };
              })
            }
            disabled={isSubmitting}
          />
        ))}
      </View>

      <ModalActions
        topAction={{
          textKey: "form.confirm",
          onPress: () => {
            setIsSubmitting(true);
            props.onSubmit(data);
          },
        }}
        bottomAction={{ textKey: "form.cancel", onPress: props.onCancel }}
      />
    </>
  );
}
