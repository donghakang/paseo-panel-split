import { test } from "node:test";
import assert from "node:assert/strict";
import { createActionBus } from "../shared/action-bus.ts";

test("an action nobody accepts is queued and runs once a handler accepts it", () => {
  const bus = createActionBus<string>();
  let visible = false;
  const seen: string[] = [];
  bus.subscribe((a) => (visible ? (seen.push(a), true) : false)); // hidden retained copy
  assert.equal(bus.dispatch("split"), false);
  visible = true;
  bus.flush();
  bus.flush();
  assert.deepEqual(seen, ["split"]);
});

test("a handled action is not queued", () => {
  const bus = createActionBus<string>();
  const seen: string[] = [];
  bus.subscribe((a) => (seen.push(a), true));
  assert.equal(bus.dispatch("x"), true);
  bus.flush();
  assert.deepEqual(seen, ["x"]);
});

test("unsubscribe stops delivery", () => {
  const bus = createActionBus<string>();
  const seen: string[] = [];
  const off = bus.subscribe((a) => (seen.push(a), true));
  off();
  bus.dispatch("y");
  assert.deepEqual(seen, []);
});
