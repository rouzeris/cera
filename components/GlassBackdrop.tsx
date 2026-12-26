import { StyleSheet, View } from "react-native";
import { useTheme } from "@/context/theme";

export type GlassBackdropProps = { radius: number; floating?: boolean };

// Android and unsupported platforms retain an opaque themed surface.
export function GlassBackdrop({ radius }: GlassBackdropProps) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radius, backgroundColor: colors.navSurface },
      ]}
    />
  );
}
