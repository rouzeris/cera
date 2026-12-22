import { Tabs } from "expo-router";
import { Calendar, NotebookPen, SprayCan, Settings } from "lucide-react-native";
import React from "react";
import { Platform } from "react-native";

import { useTheme } from "@/context/theme";
import { useIntl } from "@/context/intl";

const getTabBarHeight = () => {
  if (Platform.OS === "ios") return 88;
  if (Platform.OS === "web") return 70;
  return 60;
};

const getTabBarPaddingBottom = () => {
  if (Platform.OS === "ios") return 28;
  if (Platform.OS === "web") return 12;
  return 8;
};

export default function TabLayout() {
  const { colors } = useTheme();
  const { t } = useIntl();

  // Keep iOS tab views attached and measured between switches.
  return (
    <Tabs
      detachInactiveScreens={Platform.OS !== "ios"}
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.tabIconDefault,
        headerShown: false,
        animation: "none",
        lazy: Platform.OS !== "ios",
        freezeOnBlur: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: getTabBarHeight(),
          paddingBottom: getTabBarPaddingBottom(),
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
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.routine"),
          tabBarIcon: ({ color }) => <Calendar color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="shelf"
        options={{
          title: t("tabs.shelf"),
          tabBarIcon: ({ color }) => <SprayCan color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: t("journal.tab"),
          sceneStyle: { backgroundColor: colors.journalBackground },
          tabBarIcon: ({ color }) => <NotebookPen color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("tabs.settings"),
          tabBarIcon: ({ color }) => <Settings color={color} size={24} />,
        }}
      />
    </Tabs>
  );
}
