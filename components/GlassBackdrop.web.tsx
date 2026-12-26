import { BlurView } from "expo-blur";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { useEffect, useState } from "react";
import { useTheme } from "@/context/theme";
import type { GlassBackdropProps } from "./GlassBackdrop";

// Retain the existing Expo web blur path rather than loading an iOS module.
export function GlassBackdrop({ radius, floating }: GlassBackdropProps) {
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

  if (floating) {
    const glass =
      colorScheme === "dark"
        ? "linear-gradient(145deg, rgba(255,230,224,.10), rgba(255,230,224,.035) 48%, rgba(255,230,224,.06))"
        : "linear-gradient(145deg, rgba(255,255,255,.62), rgba(243,232,226,.48) 48%, rgba(255,255,255,.60))";
    return (
      <View
        pointerEvents="none"
        testID="cera-floating-glass"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: radius,
            borderWidth: 1,
            borderColor: colorScheme === "dark" ? "#FFE8E038" : "#B99B9055",
            backgroundColor: reduceTransparency
              ? colors.navSurface
              : "transparent",
            ...(reduceTransparency
              ? {}
              : {
                  backgroundImage: glass,
                  backdropFilter: "blur(4px) saturate(135%)",
                  boxShadow:
                    "inset 0 1px 2px rgba(255,237,229,.30), inset 0 -1px 2px rgba(255,231,225,.09), 0 4px 16px rgba(0,0,0,.24)",
                }),
            overflow: "hidden",
          } as ViewStyle,
        ]}
      />
    );
  }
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
