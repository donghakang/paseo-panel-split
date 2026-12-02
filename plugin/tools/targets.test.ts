import { test } from "node:test";
import assert from "node:assert/strict";
import { tabFromTarget, targetOfTab } from "../shared/targets.ts";
import { resourceKey } from "../shared/model.ts";

test("agent, terminal and file targets map to their own kinds", () => {
  assert.deepEqual(tabFromTarget("w", { kind: "agent", agentId: "a1" }), { workspaceId: "w", kind: "agent", ref: "a1" });
  assert.deepEqual(tabFromTarget("w", { kind: "terminal", terminalId: "t1" }), { workspaceId: "w", kind: "terminal", ref: "t1" });
  assert.deepEqual(tabFromTarget("w", { kind: "file", path: "src/a.ts", lineStart: 3 }), { workspaceId: "w", kind: "file", ref: "src/a.ts" });
});

test("views keep the whole target, with a stable key regardless of field order", () => {
  const a = tabFromTarget("w", { kind: "provider_subagent", parentAgentId: "p", subagentId: "s" })!;
  const b = tabFromTarget("w", { subagentId: "s", kind: "provider_subagent", parentAgentId: "p" })!;
  assert.equal(a.kind, "view");
  assert.equal(resourceKey(a), resourceKey(b));
  assert.deepEqual(targetOfTab({ id: "x", ...a }), { kind: "provider_subagent", parentAgentId: "p", subagentId: "s" });
});

test("diff, pull request, file tree, commit diff and new-agent drafts are views", () => {
  for (const t of [{ kind: "working_diff" }, { kind: "pull_request" }, { kind: "files" }, { kind: "commit_diff", sha: "abc" }, { kind: "draft", draftId: "d1" }]) {
    assert.equal(tabFromTarget("w", t)?.kind, "view", t.kind);
  }
});

test("unsupported targets return null", () => {
  for (const kind of ["browser", "new_tab", "setup", "plugin", "changes_tree", "nope"]) {
    assert.equal(tabFromTarget("w", { kind }), null, kind);
  }
});

test("targetOfTab round-trips agent, terminal and file", () => {
  assert.deepEqual(targetOfTab({ id: "1", workspaceId: "w", kind: "agent", ref: "a" }), { kind: "agent", agentId: "a" });
  assert.deepEqual(targetOfTab({ id: "1", workspaceId: "w", kind: "terminal", ref: "t" }), { kind: "terminal", terminalId: "t" });
  assert.deepEqual(targetOfTab({ id: "1", workspaceId: "w", kind: "file", ref: "p" }), { kind: "file", path: "p" });
});
