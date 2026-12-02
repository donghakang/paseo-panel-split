import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTree, projectIndicator } from "../shared/picker.ts";

const projects = [
  { id: "p3", name: "web" },
  { id: "p1", name: "2D" },
  { id: "p2", name: "Payments" },
  { id: "p4", name: "scratch" },
];
const workspaces = [
  { id: "w1", projectId: "p1", title: "Write docs", branch: null, indicator: "done" as const },
  { id: "w2", projectId: "p2", title: "Fix login redirect", branch: "fix/login", indicator: "running" as const },
  { id: "w3", projectId: "p3", title: "Upgrade build tools", branch: "chore/build-tools", indicator: "needs_input" as const },
  { id: "w4", projectId: "p3", title: "Refine pricing page", branch: "feat/pricing", indicator: "done" as const },
];

test("projects sort like the sidebar (case-insensitive name) and keep empty projects", () => {
  const tree = buildTree(projects, workspaces, "");
  assert.deepEqual(tree.map((p) => p.name), ["2D", "Payments", "scratch", "web"]);
  assert.deepEqual(tree.find((p) => p.id === "p4")!.workspaces, []);
  assert.equal(tree.find((p) => p.id === "p3")!.workspaces.length, 2);
});

test("search matches workspace title or branch and hides non-matching projects", () => {
  const tree = buildTree(projects, workspaces, "build");
  assert.deepEqual(tree.map((p) => p.id), ["p3"]);
  assert.deepEqual(tree[0].workspaces.map((w) => w.id), ["w3"]);
  assert.deepEqual(buildTree(projects, workspaces, "feat/pricing")[0].workspaces.map((w) => w.id), ["w4"]);
});

test("a project-name match shows all of its workspaces", () => {
  const tree = buildTree(projects, workspaces, "WEB");
  assert.deepEqual(tree.map((p) => p.id), ["p3"]);
  assert.equal(tree[0].workspaces.length, 2);
});

test("a collapsed project shows its most urgent workspace status", () => {
  assert.equal(projectIndicator(workspaces.filter((w) => w.projectId === "p3")), "needs_input");
  assert.equal(projectIndicator([{ ...workspaces[0], indicator: "done" }, { ...workspaces[1], indicator: "running" }]), "running");
  assert.equal(projectIndicator([]), null);
});
