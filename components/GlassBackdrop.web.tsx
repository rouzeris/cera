import { BlurView } from "expo-blur";
import { StyleSheet, View } from "react-native";
import { useEffect, useState } from "react";
import { useTheme } from "@/context/theme";
import type { GlassBackdropProps } from "./GlassBackdrop";

// Retain the existing Expo web blur path rather than loading an iOS module.
export function GlassBackdrop({ radius }: GlassBackdropProps) {
  const { colors, colorScheme } = useTheme();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const preference = window.matchMedia(
      "(prefers-reduced-transparency: reduce)",
    );
    const update = () => setReduceTransparency(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          // Keep the blur behind unpositioned label text and SVG icons.
          zIndex: -1,
          borderRadius: radius,
          overflow: "hidden",
          backgroundColor: reduceTransparency
            ? colors.navSurface
            : "transparent",
        },
      ]}
    >
      {!reduceTransparency && (
        <>
          <BlurView
            testID="cera-glass-blur"
            tint={colorScheme}
            intensity={48}
            style={StyleSheet.absoluteFill}
          />
          <View
            testID="cera-glass-tint"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.navSurface + "B8" },
            ]}
          />
        </>
      )}
    </View>
  );
}
