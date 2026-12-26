import { Slot } from "expo-router";

// Settings has a single screen. A nested Stack paints its default navigator
// background over the shared tab gradient, even with transparent contentStyle.
// Keep the route while letting the parent Tabs own the backdrop and header.
export default function SettingsLayout() {
  return <Slot />;
}
