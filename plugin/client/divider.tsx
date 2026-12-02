import { useMemo, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";

/** Drag handle between two split children. `onDrag` receives the pointer delta in px since press. */
export function Divider({
  dir,
  theme,
  onDragStart,
  onDrag,
}: {
  dir: "row" | "col";
  theme: PluginTheme;
  onDragStart(): void;
  onDrag(deltaPx: number): void;
}) {
  const [active, setActive] = useState(false);
  const handlers = useRef({ onDragStart, onDrag });
  handlers.current = { onDragStart, onDrag };
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          setActive(true);
          handlers.current.onDragStart();
        },
        onPanResponderMove: (_e, g) => handlers.current.onDrag(dir === "row" ? g.dx : g.dy),
        onPanResponderRelease: () => setActive(false),
        onPanResponderTerminate: () => setActive(false),
      }),
    [dir],
  );
  const row = dir === "row";
  return (
    <View
      {...responder.panHandlers}
      style={[{
        width: row ? 5 : undefined,
        height: row ? undefined : 5,
        marginHorizontal: row ? -2 : 0,
        marginVertical: row ? 0 : -2,
        zIndex: 2,
        justifyContent: "center",
        alignItems: "center",
      }, { cursor: row ? "col-resize" : "row-resize" } as object]}
    >
      <View
        style={{
          backgroundColor: active ? theme.colors.accent : theme.colors.border,
          width: row ? 1 : "100%",
          height: row ? "100%" : 1,
        }}
      />
    </View>
  );
}
