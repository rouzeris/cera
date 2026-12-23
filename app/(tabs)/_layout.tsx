import { LinearGradient } from "expo-linear-gradient";
import { Tabs } from "expo-router";
import { House, Notebook, SprayCan, Settings } from "lucide-react-native";
import React from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassBackdrop } from "@/components/GlassBackdrop";
import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";

export default function TabLayout() {
  const { colors } = useTheme();
  const { t } = useIntl();
  const { bottom } = useSafeAreaInsets();

  // Keep iOS tab views attached and measured between switches.
  return (
    <LinearGradient
      testID="tabs-background"
      colors={[colors.background, colors.bloom, colors.background]}
      locations={[0, 0.58, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <Tabs
        detachInactiveScreens={Platform.OS !== "ios"}
        screenOptions={({ navigation, route }) => {
          const state = navigation.getState();
          const active = state.routes[state.index].key === route.key;
          return {
            tabBarActiveTintColor: colors.tabIconSelected,
            tabBarLabelPosition: "below-icon",
            tabBarInactiveTintColor: colors.tabIconDefault,
            headerShown: false,
            animation: "none",
            lazy: Platform.OS !== "ios",
            freezeOnBlur: false,
            // Attached tabs share one backdrop. Paint only the selected scene.
            sceneStyle: {
              backgroundColor: "transparent",
              opacity: active ? 1 : 0,
            },
            // Keep the tab bar in normal layout flow to avoid header jumps.
            tabBarBackground: () => <GlassBackdrop radius={28} />,
            tabBarStyle: {
              backgroundColor: "transparent",
              borderTopWidth: 1,
              borderTopColor: colors.border + "55",
              borderRadius: 28,
              marginHorizontal: 16,
              marginBottom: Math.max(bottom, 10),
              elevation: 1,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -1 },
              shadowOpacity: 0.12,
              shadowRadius: 1,
              height: 72,
              paddingBottom: 8,
              paddingTop: 8,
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
    </LinearGradient>
  );
}
