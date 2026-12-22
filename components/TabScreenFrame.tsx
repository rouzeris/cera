import type { ReactNode } from "react";
import { View } from "react-native";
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

  return (
    <View style={{ flex: 1, backgroundColor, paddingTop: top }}>
      {children}
    </View>
  );
}
