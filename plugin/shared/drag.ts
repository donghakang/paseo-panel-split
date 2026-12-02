import type { DropTarget } from "./model.ts";

export type { DropTarget } from "./model.ts";

export interface Rect { x: number; y: number; w: number; h: number }

export interface DropGroupRects {
  id: string;
  tabBar: Rect;
  content: Rect;
  tabRects: Rect[];
}

const inside = (p: { x: number; y: number }, r: Rect) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Edge zones are the outer 25% of the content on each side; the nearest edge wins in corners. */
export function resolveDrop(p: { x: number; y: number }, groups: DropGroupRects[]): DropTarget | null {
  for (const g of groups) {
    if (inside(p, g.tabBar)) {
      const index = g.tabRects.findIndex((r) => r.x + r.w / 2 > p.x);
      return { type: "tabbar", groupId: g.id, index: index < 0 ? g.tabRects.length : index };
    }
    if (inside(p, g.content)) {
      const c = g.content;
      const fx = (p.x - c.x) / c.w;
      const fy = (p.y - c.y) / c.h;
      const edges = [
        { edge: "left" as const, d: fx },
        { edge: "right" as const, d: 1 - fx },
        { edge: "top" as const, d: fy },
        { edge: "bottom" as const, d: 1 - fy },
      ].filter((e) => e.d < 0.25);
      if (edges.length === 0) return { type: "center", groupId: g.id };
      edges.sort((a, b) => a.d - b.d);
      return { type: "edge", groupId: g.id, edge: edges[0].edge };
    }
  }
  return null;
}
