// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import type {
  EventArg,
  NavigatorScreenParams,
  ParamListBase,
  StaticScreenProps,
  TabNavigationState,
} from "@react-navigation/native";
import {
  createStaticNavigation,
  useIsFocused,
  useNavigation,
} from "@react-navigation/native";
import {
  createNativeStackNavigator,
  createNativeStackScreen,
} from "@react-navigation/native-stack";
import { PortalHost } from "@rn-primitives/portal";
import { Suspense, useCallback, useMemo, useRef } from "react";
import { StyleSheet } from "react-native";
import { PortalHost as TeleportHost } from "react-native-teleport";

import { MediaOverlayProvider } from "~/_next/features/media/modules/overlay";
import Album from "~/_next/app/album/[id]";
import { albumQuery } from "~/_next/app/album/[id]/_loader";
import Artist from "~/_next/app/artist/[id]";
import { artistQuery } from "~/_next/app/artist/[id]/_loader";
import ArtistTopTracks from "~/_next/app/artist/[id]/top-tracks";
import Genre from "~/_next/app/genre/[id]";
import { genreQuery } from "~/_next/app/genre/[id]/_loader";
import Playlist from "~/_next/app/playlist/[id]";
import { playlistQuery } from "~/_next/app/playlist/[id]/_loader";

import Home from "./screens/HomeView";
import Albums from "./screens/albums/View";
import Artists from "./screens/artists/View";
import Folders from "./screens/folders/View";
import Genres from "./screens/genres/View";
import Upcoming from "./screens/now-playing/UpcomingView";
import NowPlaying from "./screens/now-playing/View";
import CreatePlaylist from "./screens/playlists/CreateView";
import ModifyPlaylist from "./screens/playlists/ModifyView";
import Playlists from "./screens/playlists/View";
import AppearanceSettings from "./screens/settings/AppearanceSettingsView";
import AppUpdate from "./screens/settings/AppUpdateView";
import ExperimentalSettings from "./screens/settings/ExperimentalSettingsView";
import PackageLicense from "./screens/settings/PackageLicenseView";
import PlaybackSettings from "./screens/settings/PlaybackSettingsView";
import ScanningSettings from "./screens/settings/ScanningSettingsView";
import ThirdParty from "./screens/settings/ThirdPartyView";
import Settings from "./screens/settings/View";
import ModifyTrack from "./screens/tracks/ModifyView";
import Tracks from "./screens/tracks/View";
import { TrackSheet } from "./screens/tracks/sheets/TrackSheet";
import { ArtistsSheet } from "./sheets/ArtistsSheet";
import AudioEffectScreenGroup from "~/modules/audio/_screens";
import FontScreenGroup from "~/modules/customization/font/screens";
import ThemeScreenGroup from "~/modules/customization/theme/screens";
import InsightsScreenGroup from "~/modules/insights/screens";
import LyricScreenGroup from "~/modules/lyric/screens";
import Search from "~/modules/search/screens/View";

import { PlayFromProvider } from "~/_next/features/media/modules/play-from";
import { preferenceStore, usePreferenceStore } from "~/stores/Preference/store";
import { useTabsByVisibility } from "~/stores/Preference/hooks";
import { useBackHandler } from "~/hooks/useBackHandler";

import type { MediaList } from "~/_next/features/media/types";
import { ensureQueryData } from "~/lib/react-query";
import { capitalize } from "~/utils/string";
import type { Tab } from "~/stores/Preference/types";
import { MultiSelectListeners } from "~/_next/features/multi-select";
import { TrackMultiSelectListeners } from "~/modules/media/multiSelect/TrackMultiSelectListeners";
import { BottomActions } from "./components/BottomActions";
import { DeferredRender } from "./components/DeferredRender";
import { PagePlaceholder } from "./components/Placeholder";
import { TopAppBar } from "./components/TopAppBar";

import { ScrollContextProvider } from "~/_next/shared/modules/scroll";
import { SearchProvider } from "~/_next/shared/modules/search";

//#region Root Screens
type TabState = EventArg<
  "state",
  any,
  { state: TabNavigationState<ParamListBase> }
>;

const MaterialTopTab = createMaterialTopTabNavigator();

let canResetHomeScreens = false;
const noop = () => null;

const RootScreenComponents = {
  album: Albums,
  artist: Artists,
  folder: Folders,
  genre: Genres,
  home: Home,
  playlist: Playlists,
  track: Tracks,
} as const;

type RootScreensProps = StaticScreenProps<
  NavigatorScreenParams<{
    Home: undefined;
    Folders: { path?: string } | undefined;
    Playlists: undefined;
    Tracks: undefined;
    Albums: undefined;
    Artists: undefined;
    Genres: undefined;
  }>
>;

type HomeScreenNames = "Home" | `${Capitalize<Exclude<Tab, "home">>}s`;

function getHomeScreenName(tabKey: Tab) {
  if (tabKey === "home") return "Home";
  return `${capitalize(tabKey)}s` as const;
}

function RootScreens(_: RootScreensProps) {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const homeTab = usePreferenceStore((s) => s.homeTab);
  const { displayedTabs, hiddenTabs } = useTabsByVisibility();
  // Should be fine to store history stack in ref as it doesn't affect rendering.
  //  - https://react.dev/learn/referencing-values-with-refs#when-to-use-refs
  const historyStack = useRef<string[]>([]);

  const homeTabName = useMemo(() => {
    if (!displayedTabs.includes(homeTab)) {
      // FIXME: Current workaround to `Couldn't find a screen named 'Home'
      // to use as 'initialRouteName'.` after the `v2.6.0` release.
      //  - One of the potential causes is the migration failing as some
      //  users also encountered `Call to function 'NativeDatabase.prepareAsync'
      //  has been rejected.`.
      //  - Though there were some users got the screen error but didn't encounter
      //  the database issue.
      if (!canResetHomeScreens) {
        // eslint-disable-next-line react-hooks/globals
        canResetHomeScreens = true;
        // Reset home tab preferences if we have a mismatch.
        preferenceStore.setState({
          homeTab: "home",
          tabsOrder: [
            "home",
            "folder",
            "playlist",
            "track",
            "album",
            "artist",
            "genre",
          ],
          tabsVisibility: {
            album: true,
            artist: true,
            folder: true,
            genre: true,
            home: true,
            playlist: true,
            track: true,
          },
        });
      }
      if (!displayedTabs[0]) return undefined;
      return getHomeScreenName(displayedTabs[0]);
    }
    return getHomeScreenName(homeTab);
  }, [displayedTabs, homeTab]);

  /** Manually handle the back gesture since the old strategy no longer works. */
  useBackHandler(
    () => {
      // Remove hidden tabs before handling back gesture.
      historyStack.current = historyStack.current.filter(
        (screenName) =>
          !hiddenTabs.some((t) =>
            screenName.startsWith(`${getHomeScreenName(t)}-`),
          ),
      );
      if (historyStack.current.length === 1) return false;
      const prevScreenName = historyStack.current.at(-2)!.split("-")[0]!;
      navigation.navigate("HomeScreens", {
        screen: prevScreenName as HomeScreenNames,
      });
      return true;
    },
    [navigation, hiddenTabs],
    isFocused,
  );

  /** Have Tab history operate like Stack history. */
  const trackHistoryStack = useCallback((e: TabState) => {
    // Get top of history.
    const { key: currKey } = e.data.state.history.at(-1)!;
    if (historyStack.current.length === 0) {
      // Initiate the current history stack by putting in the "Home" route.
      historyStack.current.push(currKey);
    } else {
      // See if route was seen previously.
      const atIndex = historyStack.current.findIndex((k) => currKey === k);
      // Handle if we visited this tab earlier.
      if (atIndex !== -1) {
        historyStack.current = historyStack.current.toSpliced(atIndex + 1);
      } else {
        historyStack.current.push(currKey);
      }
    }
  }, []);

  const listeners = useMemo(
    () => ({ state: trackHistoryStack }),
    [trackHistoryStack],
  );

  return (
    <MaterialTopTab.Navigator
      initialRouteName={homeTabName}
      backBehavior="none"
      tabBar={noop}
      screenListeners={listeners}
    >
      {displayedTabs.map((tabKey) => (
        <MaterialTopTab.Screen
          key={tabKey}
          name={getHomeScreenName(tabKey)}
          // @ts-expect-error - Typing for screens should be compatible.
          component={RootScreenComponents[tabKey]}
          initialParams={tabKey === "folder" ? { path: undefined } : {}}
          options={{ inactiveBehavior: "none", lazy: true }}
        />
      ))}
    </MaterialTopTab.Navigator>
  );
}
//#endregion

//#region Static Route Config
export const RootStack = createNativeStackNavigator({
  initialRouteName: "HomeScreens",
  layout: ({ children }) => (
    <MediaOverlayProvider>
      {children}
      <BottomActions />
      <TrackSheet />
      <ArtistsSheet />
      <TrackMultiSelectListeners />
      <MultiSelectListeners />
      <PortalHost />
      <TeleportHost name="default" style={StyleSheet.absoluteFill} />
    </MediaOverlayProvider>
  ),
  screenLayout: ({ children }) => <DeferredRender>{children}</DeferredRender>,
  screenOptions: {
    header: TopAppBar,
    title: "",
  },
  screens: {
    HomeScreens: {
      screen: RootScreens,
      options: { headerShown: false },
    },
    NowPlaying: {
      screen: NowPlaying,
      linking: {
        path: "now-playing",
      },
      //? Prevents blank screen when opening caused by deferred render.
      layout: ({ children }) => children,
      options: {
        headerShown: false,
        presentation: "formSheet",
        sheetCornerRadius: 24,
        sheetElevation: 0,
        sheetShouldOverflowTopInset: true,
      },
    },
    Search,
    Settings: {
      screen: Settings,
      options: { title: "term.settings" },
    },
    Upcoming: {
      screen: Upcoming,
      options: {
        headerShown: false,
        presentation: "formSheet",
        sheetCornerRadius: 24,
        sheetElevation: 0,
        sheetShouldOverflowTopInset: true,
      },
    },
  },
  groups: {
    AudioEffect: AudioEffectScreenGroup,
    Current: {
      screenLayout: ({ route: { name, params }, children }) => {
        const id = (params as { id: string }).id;
        return (
          <PlayFromProvider
            type={name.replace("TopTracks", "").toLowerCase() as MediaList}
            id={id}
          >
            <SearchProvider>
              <ScrollContextProvider>
                <Suspense
                  //? Reset Suspense boundary on navigation.
                  //?   - https://react.dev/reference/react/Suspense#resetting-suspense-boundaries-on-navigation
                  key={`${name}-${id}`}
                  fallback={
                    <PagePlaceholder
                      isPending
                      wrapperClassName="pt-safe-offset-18"
                    />
                  }
                >
                  {children}
                </Suspense>
              </ScrollContextProvider>
            </SearchProvider>
          </PlayFromProvider>
        );
      },
      screenOptions: { headerShown: false },
      screens: {
        Album: createNativeStackScreen({
          screen: Album,
          UNSTABLE_loader: async ({ params }) => {
            await ensureQueryData(albumQuery(params.id));
          },
        }),
        Artist: createNativeStackScreen({
          screen: Artist,
          UNSTABLE_loader: async ({ params }) => {
            await ensureQueryData(artistQuery(params.id));
          },
        }),
        ArtistTopTracks: createNativeStackScreen({
          screen: ArtistTopTracks,
          UNSTABLE_loader: async ({ params }) => {
            await ensureQueryData(artistQuery(params.id));
          },
          options: {
            animation: "fade",
            //? When using the "fade" animation & "adaptive" themes, we see a "flash"
            //? of the globally defined background color, which might disorienting.
            //? We solve this by having the screen not have a background color.
            presentation: "transparentModal",
          },
        }),
        Genre: createNativeStackScreen({
          screen: Genre,
          UNSTABLE_loader: async ({ params }) => {
            await ensureQueryData(genreQuery(params.id));
          },
        }),
        Playlist: createNativeStackScreen({
          screen: Playlist,
          UNSTABLE_loader: async ({ params }) => {
            await ensureQueryData(playlistQuery(params.id));
          },
        }),
      },
    },
    Font: FontScreenGroup,
    Form: {
      screens: {
        CreatePlaylist: {
          screen: CreatePlaylist,
          options: { title: "form.create" },
        },
        ModifyPlaylist: {
          screen: ModifyPlaylist,
          options: { title: "form.edit" },
        },
        ModifyTrack: {
          screen: ModifyTrack,
          options: { title: "form.edit" },
        },
      },
    },
    Insights: InsightsScreenGroup,
    Lyric: LyricScreenGroup,
    Setting: {
      screenOptions: {
        animation: "fade",
      },
      screens: {
        AppUpdate: {
          screen: AppUpdate,
          options: { title: "feat.appUpdate.title" },
        },
        AppearanceSettings: {
          screen: AppearanceSettings,
          options: { title: "feat.appearance.title" },
        },
        PlaybackSettings: {
          screen: PlaybackSettings,
          options: { title: "feat.playback.title" },
        },
        ScanningSettings: {
          screen: ScanningSettings,
          options: { title: "feat.scanning.title" },
        },
        ExperimentalSettings: {
          screen: ExperimentalSettings,
          options: { title: "feat.experimental.title" },
        },
        ThirdParty: {
          screen: ThirdParty,
          options: { title: "feat.thirdParty.title" },
        },
        PackageLicense,
      },
    },
    Theme: ThemeScreenGroup,
  },
});

export const Navigation = createStaticNavigation(RootStack);
//#endregion
