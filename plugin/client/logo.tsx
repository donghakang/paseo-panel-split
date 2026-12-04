import type { PluginIconProps } from "@getpaseo/plugin";
import { View } from "react-native";

/** Panel Split mark: a framed window split into a solid main pane and two stacked side panes. Views, not SVG, so every icon slot renders it in its own color. */
export function PanelSplitLogo({ size, color }: PluginIconProps) {
  const line = Math.max(1.25, size / 10);
  const gap = Math.max(1, size / 12);
  return (
    <View style={{ width: size, height: size, borderWidth: line, borderColor: color, borderRadius: size * 0.24, padding: gap, flexDirection: "row", gap }}>
      <View style={{ flex: 1.1, backgroundColor: color, borderRadius: size * 0.1 }} />
      <View style={{ flex: 1, gap }}>
        <View style={{ flex: 1, borderWidth: line * 0.8, borderColor: color, borderRadius: size * 0.08 }} />
        <View style={{ flex: 1, borderWidth: line * 0.8, borderColor: color, borderRadius: size * 0.08 }} />
      </View>
    </View>
  );
}
