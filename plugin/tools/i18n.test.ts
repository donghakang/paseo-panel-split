import { test } from "node:test";
import assert from "node:assert/strict";
import { en, ko } from "../shared/i18n.ts";

const placeholders = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

test("ko has exactly the en keys", () => {
  assert.deepEqual(Object.keys(ko).sort(), Object.keys(en).sort());
});

test("no message is empty and placeholders match", () => {
  for (const k of Object.keys(en) as Array<keyof typeof en>) {
    assert.ok(en[k].trim(), `en.${k}`);
    assert.ok(ko[k].trim(), `ko.${k}`);
    assert.deepEqual(placeholders(ko[k]), placeholders(en[k]), k);
  }
});
