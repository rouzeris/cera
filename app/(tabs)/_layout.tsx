import { LinearGradient } from "expo-linear-gradient";
import { Tabs } from "expo-router";
import { House, Notebook, SprayCan, Settings } from "lucide-react-native";
import React from "react";
import { Platform, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TAB_BAR_HEIGHT } from "@/components/TabScreenFrame";
import { GlassBackdrop } from "@/components/GlassBackdrop";
import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";

export default function TabLayout() {
  const { colors, colorScheme } = useTheme();
  const { t } = useIntl();
  const { bottom } = useSafeAreaInsets();

  // The web preview uses the approved asymmetric blood-red background.
  const organic = Platform.OS === "web" && colorScheme === "dark";
  const Backdrop = organic ? View : LinearGradient;
  const gradient = organic
    ? ({
        backgroundColor: colors.background,
        backgroundImage:
          "radial-gradient(ellipse 62% 24% at 9% 44%, rgba(55,9,10,.88) 0%, rgba(52,8,9,.5) 40%, transparent 100%), radial-gradient(ellipse 70% 27% at 86% 58%, rgba(55,9,10,.88) 0%, rgba(46,8,9,.50) 43%, transparent 100%), radial-gradient(ellipse 46% 35% at 49% 51%, #2B0708 0%, transparent 100%)",
      } as ViewStyle)
    : undefined;
  // Keep iOS tab views attached and measured between switches.
  return (
    <Backdrop
      testID="tabs-background"
      colors={[colors.background, colors.bloom, colors.background]}
      locations={[0, 0.58, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ flex: 1 }, gradient]}
    >
      <Tabs
        detachInactiveScreens={Platform.OS !== "ios"}
        screenOptions={({ navigation, route }) => {
          const state = navigation.getState();
          const active = state.routes[state.index].key === route.key;
          return {
            tabBarActiveTintColor: colors.tabIconSelected,
            tabBarLabelPosition: "below-icon",
            tabBarInactiveTintColor: colors.neutral,
            headerShown: false,
            animation: "none",
            lazy: Platform.OS !== "ios",
            freezeOnBlur: false,
            // Attached tabs share one backdrop. Paint only the selected scene.
            sceneStyle: {
              backgroundColor: "transparent",
              opacity: active ? 1 : 0,
            },
            // The scroll views reserve enough bottom content inset for the floating bar.
            tabBarBackground: () => <GlassBackdrop radius={37} floating />,
            tabBarActiveBackgroundColor: colors.background + "59",
            tabBarItemStyle: { borderRadius: 30, overflow: "hidden" },
            tabBarHideOnKeyboard: true,
            tabBarStyle: {
              backgroundColor: "transparent",
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              borderWidth: 0,
              borderTopWidth: 0,
              borderRadius: 37,
              marginHorizontal: 16,
              marginBottom: Math.max(bottom, 10),
              elevation: 1,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -1 },
              shadowOpacity: 0.12,
              shadowRadius: 1,
              height: TAB_BAR_HEIGHT,
              paddingBottom: 5,
              paddingTop: 5,
              paddingHorizontal: 5,
            },
            tabBarLabelStyle: {
              fontFamily: Platform.select({
                ios: "System",
                android: "Roboto",
                web: "system-ui",
              }),
              fontSize: 12,
              lineHeight: 16,
              minHeight: 16,
              paddingBottom: 2,
              transform: [{ translateY: 2 }],
              fontWeight: "500",
            },
          };
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("tabs.routine"),
            tabBarIcon: ({ color }) => (
              <House color={color} size={25} strokeWidth={1.7} />
            ),
          }}
        />
        <Tabs.Screen
          name="shelf"
          options={{
            title: t("tabs.shelf"),
            tabBarIcon: ({ color }) => (
              // The can carries most of the icon's weight to the right of its spray.
              <View style={{ transform: [{ translateX: -4 }] }}>
                <SprayCan color={color} size={25} strokeWidth={1.7} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="journal"
          options={{
            title: t("journal.tab"),
            tabBarIcon: ({ color }) => (
              <Notebook color={color} size={25} strokeWidth={1.7} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t("tabs.settings"),
            tabBarIcon: ({ color }) => (
              <Settings color={color} size={25} strokeWidth={1.7} />
            ),
          }}
        />
      </Tabs>
    </Backdrop>
  );
}
