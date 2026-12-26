import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Read the navigator's existing insets instead of letting each native
// SafeAreaView recalculate its padding when its tab becomes visible.
export const TAB_BAR_HEIGHT = 72;
export function useFloatingTabInset() {
  const { bottom } = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(bottom, 10);
}

export function TabScreenFrame({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return <View style={{ flex: 1, paddingTop: top }}>{children}</View>;
}
