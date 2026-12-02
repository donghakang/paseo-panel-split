import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveTabResource } from "../shared/resource.ts";
import type { Tab } from "../shared/model.ts";

const agent: Tab = { id: "1", workspaceId: "w", kind: "agent", ref: "a" };
const term: Tab = { id: "2", workspaceId: "w", kind: "terminal", ref: "t" };
const file: Tab = { id: "3", workspaceId: "w", kind: "file", ref: "README.md" };
const facts = { hydrated: true, workspaceExists: true };

test("agents/terminals are ok while their workspace exists (lists load async; the native panel shows its own not-found)", () => {
  assert.equal(resolveTabResource(agent, facts), "ok");
  assert.equal(resolveTabResource(term, facts), "ok");
});
test("a tab whose workspace is gone is unavailable", () => {
  assert.equal(resolveTabResource(file, { ...facts, workspaceExists: false }), "unavailable");
});
test("files are ok while their workspace exists", () => {
  assert.equal(resolveTabResource(file, facts), "ok");
});
test("present resources are ok", () => {
  assert.equal(resolveTabResource(agent, facts), "ok");
  assert.equal(resolveTabResource(term, facts), "ok");
});
test("before client state hydrates nothing is declared unavailable", () => {
  assert.equal(resolveTabResource(agent, { hydrated: false, workspaceExists: false }), "loading");
});
