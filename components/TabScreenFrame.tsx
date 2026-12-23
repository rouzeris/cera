import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/context/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Read the navigator's existing insets instead of letting each native
// SafeAreaView recalculate its padding when its tab becomes visible.
export function TabScreenFrame({
  backgroundColor,
  children,
}: {
  backgroundColor: string;
  children: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor, paddingTop: top }}>
      <LinearGradient
        pointerEvents="none"
        colors={[backgroundColor, colors.bloom, backgroundColor]}
        locations={[0, 0.58, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
