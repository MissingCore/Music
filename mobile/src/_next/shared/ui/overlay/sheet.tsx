// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import type { TrueSheetProps } from "@lodev09/react-native-true-sheet";
import { TrueSheet } from "@lodev09/react-native-true-sheet";
import {
  createContext,
  use,
  useCallback,
  useImperativeHandle,
  useRef,
} from "react";
import type { ViewProps } from "react-native";
import { View, useWindowDimensions } from "react-native";
import type { AnimatedRef } from "react-native-reanimated";
import { useAnimatedRef } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

import { GestureHandlerRootView } from "../_primitives/gesture-handler-root-view";
import type { LegendListProps } from "../_primitives/legend-list";
import { LegendList } from "../_primitives/legend-list";
import type { ScrollViewProps } from "../_primitives/scroll-view";
import { ScrollView } from "../_primitives/scroll-view";
import { useTheme } from "../../modules/theme";
import { cn } from "../../modules/theme/utils";

const WrappedSheet = withUniwind(TrueSheet);

export type SheetRef = React.RefObject<TrueSheet | null>;

const SheetRefContext = createContext<SheetRef | undefined>(undefined);

export function useSheetRef() {
  return useRef<TrueSheet>(null);
}

/** Get the ref of the sheet this is used in. */
export function useParentSheetRef() {
  return use(SheetRefContext);
}

/** Wraps a callback with a function that dismisses the sheet. */
export function useSheetAction() {
  const sheetRef = useParentSheetRef();
  return useCallback(
    (cb: () => void | Promise<void>) => {
      return async () => {
        sheetRef?.current?.dismiss();
        await cb();
      };
    },
    [sheetRef],
  );
}

//#region Scroll Context
const ScrollableRefContext = createContext<AnimatedRef<any>>(null as never);
//#endregion

//#region Sheet
interface SheetProps extends Pick<
  TrueSheetProps,
  "dismissible" | "children" | "header" | "footer"
> {
  ref?: SheetRef;

  /** Called when sheet is dismissed. */
  onCleanup?: VoidFunction;
  /** Callback to know if the sheet is the topmost presented sheet. */
  getFocusState?: (focused: boolean) => void;

  /**
   * Deduction of max sheet height. This makes sense for portrait mode as
   * when in landscape, sheets behind the top-most sheet will resize to
   * that sheet's height.
   */
  stackedOffset?: number;
}

export function Sheet(props: SheetProps) {
  const { background: backgroundColor } = useTheme().colors;
  const scrollableRef = useAnimatedRef();

  const topOffset = useSafeAreaInsets().top;
  const screenHeight = useWindowDimensions().height;
  const sheetMaxHeight = screenHeight - topOffset - (props.stackedOffset ?? 0);

  return (
    <ScrollableRefContext value={scrollableRef}>
      <WrappedSheet
        ref={props.ref}
        detents={["auto"]}
        dismissible={props.dismissible}
        scrollableRef={scrollableRef}
        scrollableOptions={{ keyboardScrollOffset: 16 }}
        maxContentHeight={sheetMaxHeight}

        onWillFocus={() => props.getFocusState?.(true)}
        onWillBlur={() => props.getFocusState?.(false)}
        onDidDismiss={() => {
          props.onCleanup?.();
          props.getFocusState?.(false);
        }}

        header={props.header}
        headerStyle={{ backgroundColor }}
        //? We get incorrect automatic insets for `SheetLegendList` if we
        //? don't provide a footer with a height.
        footer={props.footer ?? <SheetFooter className="px-0 pb-safe!" />}
        footerOptions={{ position: "absolute" }}

        grabber={false}
        cornerRadius={24}
        backgroundColor={backgroundColor}
        style={{ backgroundColor }}
      >
        <SheetRefContext value={props.ref}>
          <GestureHandlerRootView className="shrink grow">
            {props.children}
          </GestureHandlerRootView>
        </SheetRefContext>
      </WrappedSheet>
    </ScrollableRefContext>
  );
}
//#endregion

//#region Decoration
export function SheetFooter({ className, style, ...props }: ViewProps) {
  const { bottom } = useSafeAreaInsets();
  const { background: backgroundColor } = useTheme().colors;
  return (
    <View
      {...props}
      className={cn("min-h-px px-2 pb-safe-offset-2", className)}
      style={[{ backgroundColor, marginBottom: -bottom }, style]}
    />
  );
}
//#endregion

//#region Scrollables
export function SheetLegendList<TData>({
  ref,
  contentContainerClassName,
  ...props
}: LegendListProps<TData>) {
  const scrollableRef = use(ScrollableRefContext);
  useImperativeHandle(ref, () => scrollableRef.current);
  return (
    <LegendList
      ref={scrollableRef}
      {...props}
      contentContainerClassName={cn(
        "gap-1.5 p-2",
        //? Used to get rid of weird hacks for removing the extra padding when
        //? we render a footer.
        { "pt-0": props.data?.length === 0 },
        contentContainerClassName,
      )}
    />
  );
}
//#endregion

//#region Scrollable Sheet
/** Sheet with contents wrapped in `ScrollView`. */
export function ScrollableSheet({
  children,
  className,
  contentContainerClassName,
  ...props
}: SheetProps & { className?: string; contentContainerClassName?: string }) {
  return (
    <Sheet {...props}>
      <SheetScrollView
        className={className}
        contentContainerClassName={contentContainerClassName}
      >
        {children}
      </SheetScrollView>
    </Sheet>
  );
}

function SheetScrollView({
  contentContainerClassName,
  ...props
}: Omit<ScrollViewProps, "ref">) {
  const scrollableRef = use(ScrollableRefContext);
  return (
    <ScrollView
      ref={scrollableRef}
      {...props}
      contentContainerClassName={cn("gap-4 p-2", contentContainerClassName)}
    />
  );
}
//#endregion
