import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveDrop } from "../shared/drag.ts";

const g = {
  id: "g1",
  tabBar: { x: 0, y: 0, w: 400, h: 30 },
  content: { x: 0, y: 30, w: 400, h: 400 },
  tabRects: [
    { x: 0, y: 0, w: 100, h: 30 },
    { x: 100, y: 0, w: 100, h: 30 },
  ],
};

test("left 25% of content is the left edge", () => {
  assert.deepEqual(resolveDrop({ x: 20, y: 230 }, [g]), { type: "edge", groupId: "g1", edge: "left" });
});

test("bottom 25% of content is the bottom edge", () => {
  assert.deepEqual(resolveDrop({ x: 200, y: 420 }, [g]), { type: "edge", groupId: "g1", edge: "bottom" });
});

test("content center joins the group", () => {
  assert.deepEqual(resolveDrop({ x: 200, y: 230 }, [g]), { type: "center", groupId: "g1" });
});

test("tab bar between tab 0 and tab 1 midpoints inserts at 1", () => {
  assert.deepEqual(resolveDrop({ x: 90, y: 10 }, [g]), { type: "tabbar", groupId: "g1", index: 1 });
});

test("tab bar right of every tab inserts at the end", () => {
  assert.deepEqual(resolveDrop({ x: 380, y: 10 }, [g]), { type: "tabbar", groupId: "g1", index: 2 });
});

test("outside every rect cancels", () => {
  assert.equal(resolveDrop({ x: 900, y: 900 }, [g]), null);
});
