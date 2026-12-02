import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import type { PluginTheme } from "@getpaseo/plugin";
import { resolveDrop, type DropGroupRects, type Rect } from "../shared/drag";
import type { DropTarget, Tab } from "../shared/model";
import { moveTab } from "../shared/split-tree";
import type { DragHooks } from "./split-view";
import { updateActiveDeck } from "./use-deck-state";

interface PointerLike { clientX: number; clientY: number; button?: number; key?: string }
declare const window:
  | {
      addEventListener(type: string, fn: (e: PointerLike) => void, capture?: boolean): void;
      removeEventListener(type: string, fn: (e: PointerLike) => void, capture?: boolean): void;
    }
  | undefined;

type Measurable = View | null;
interface Registered { tabBar: Measurable; content: Measurable; tabs: Measurable[] }

const measure = (el: Measurable): Promise<Rect | null> =>
  new Promise((resolve) => {
    if (!el) return resolve(null);
    el.measureInWindow((x, y, w, h) => resolve({ x, y, w, h }));
  });

async function measureAll(groups: Map<string, Registered>): Promise<DropGroupRects[]> {
  const out: DropGroupRects[] = [];
  for (const [id, g] of groups) {
    const [tabBar, content, ...tabs] = await Promise.all([measure(g.tabBar), measure(g.content), ...g.tabs.map(measure)]);
    if (tabBar && content) out.push({ id, tabBar, content, tabRects: tabs.filter((r): r is Rect => r !== null) });
  }
  return out;
}

const THRESHOLD = 6;

/**
 * Drag a tab chip: tab bar = reorder/move, content center = join, content edge = new split. Esc cancels.
 * shortcut: DOM pointer events, so desktop and web only (the spec's supported clients).
 */
export function useDrag(theme: PluginTheme): { hooks: DragHooks; layer: null } {
  const groups = useRef(new Map<string, Registered>()).current;
  const [target, setTarget] = useState<DropTarget | null>(null);
  const active = useRef<(() => void) | null>(null);
  useEffect(() => () => active.current?.(), []);

  const start = (tab: Tab, e: PointerLike) => {
    if (typeof window === "undefined" || (e.button ?? 0) !== 0) return;
    const origin = { x: e.clientX, y: e.clientY };
    let rects: DropGroupRects[] = [];
    let dragging = false;
    const end = () => {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", end, true);
      window.removeEventListener("blur", end, true);
      window.removeEventListener("keydown", key, true);
      active.current = null;
      setTarget(null);
    };
    const move = (ev: PointerLike) => {
      if (!dragging) {
        if (Math.abs(ev.clientX - origin.x) + Math.abs(ev.clientY - origin.y) < THRESHOLD) return;
        dragging = true;
        void measureAll(groups).then((m) => (rects = m));
      }
      const next = resolveDrop({ x: ev.clientX, y: ev.clientY }, rects);
      setTarget((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    const up = (ev: PointerLike) => {
      const drop = dragging ? resolveDrop({ x: ev.clientX, y: ev.clientY }, rects) : null;
      end();
      if (drop) updateActiveDeck((d) => moveTab(d, tab.id, drop));
    };
    const key = (ev: PointerLike) => {
      if (ev.key === "Escape" && dragging) end();
    };
    active.current?.();
    active.current = end;
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", end, true);
    window.addEventListener("blur", end, true);
    window.addEventListener("keydown", key, true);
  };

  const hooks = useMemo<DragHooks>(
    () => ({
      tabHandlers: (tab) => ({ onPointerDown: (e: { nativeEvent: PointerLike }) => start(tab, e.nativeEvent) }),
      registerGroup: (id, el) => void groups.set(id, el),
      unregisterGroup: (id) => void groups.delete(id),
      overlay: (groupId) => {
        if (!target || target.groupId !== groupId) return null;
        const base = { position: "absolute" as const, backgroundColor: theme.colors.accent, opacity: 0.18, pointerEvents: "none" as const };
        if (target.type === "tabbar") return <View style={{ ...base, opacity: 1, top: 0, left: 0, right: 0, height: 2 }} />;
        if (target.type === "center") return <View style={{ ...base, top: 0, left: 0, right: 0, bottom: 0 }} />;
        const half = {
          left: { top: 0, bottom: 0, left: 0, width: "50%" },
          right: { top: 0, bottom: 0, right: 0, width: "50%" },
          top: { left: 0, right: 0, top: 0, height: "50%" },
          bottom: { left: 0, right: 0, bottom: 0, height: "50%" },
        }[target.edge];
        return <View style={{ ...base, ...(half as object) }} />;
      },
    }),
    [target, theme],
  );
  return { hooks, layer: null };
}
