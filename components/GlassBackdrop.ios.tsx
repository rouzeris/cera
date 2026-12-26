import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  TurboModuleRegistry,
  View,
} from "react-native";
import { useTheme } from "@/context/theme";
import type { GlassBackdropProps } from "./GlassBackdrop";

// An old development build or iOS < 26 may not have the native module.
function getNativeGlass(): typeof import("@callstack/liquid-glass") | null {
  if (
    Number.parseInt(String(Platform.Version), 10) < 26 ||
    !TurboModuleRegistry.get("NativeLiquidGlassModule")
  ) {
    return null;
  }
  // Load only after confirming the TurboModule exists (including Expo Go).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@callstack/liquid-glass");
}

const nativeGlass = getNativeGlass();

export function GlassBackdrop({ radius, floating }: GlassBackdropProps) {
  const { colors, colorScheme } = useTheme();
  const [reduceTransparency, setReduceTransparency] = useState(true);

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduceTransparency,
    );
    void AccessibilityInfo.isReduceTransparencyEnabled().then(
      (enabled) => {
        if (active) setReduceTransparency(enabled);
      },
      () => {},
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  if (nativeGlass?.isLiquidGlassSupported && !reduceTransparency) {
    const { LiquidGlassView } = nativeGlass;
    return (
      <LiquidGlassView
        pointerEvents="none"
        effect="regular"
        animated={false}
        colorScheme={colorScheme}
        tintColor={colors.navSurface + (floating ? "22" : "55")}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
    );
  }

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
