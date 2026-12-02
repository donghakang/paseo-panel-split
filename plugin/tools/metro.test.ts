import { test } from "node:test";
import assert from "node:assert/strict";
import { findModuleId, resolveContract } from "../shared/metro.ts";

const src = [
  "var __BUNDLE_START_TIME__=1;",
  '__d(function(g,r,i,a,m,e,d){"use strict";e.Foo=function(){}},12,[1,2]);',
  '__d(function(g,r,i,a,m,e,d){Object.defineProperty(e,"Bar",{get:function(){return 1}})},40,[]);',
  '__d(function(g,r,i,a,m,e,d){e.Baz=3},7,[12]);',
].join("\n");

test("finds a module by assignment export", () => assert.equal(findModuleId(src, "Foo"), 12));
test("finds a module by defineProperty export", () => assert.equal(findModuleId(src, "Bar"), 40));
test("returns null for a missing export", () => assert.equal(findModuleId(src, "Nope"), null));
test("resolveContract lists missing names and ids for found ones", () => {
  const r = resolveContract(src, ["Foo", "Nope", "Baz"]);
  assert.deepEqual(r.missing, ["Nope"]);
  assert.deepEqual(r.ids, { Foo: 12, Baz: 7 });
});
test("resolveContract accepts an alias", () => {
  const r = resolveContract(src, ["Qux"], { Qux: ["Qux", "Baz"] });
  assert.deepEqual(r, { ids: { Qux: 7 }, missing: [], names: { Qux: "Baz" } });
});
