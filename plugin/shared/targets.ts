import type { Tab } from "./model.ts";

/** A Paseo workspace tab target, e.g. { kind: "agent", agentId }. */
export type NativeTarget = { kind: string } & Record<string, unknown>;

const VIEW_KINDS = new Set(["working_diff", "pull_request", "files", "commit_diff", "provider_subagent", "draft"]);

function canonical(target: NativeTarget): string {
  return JSON.stringify(Object.fromEntries(Object.entries(target).sort(([a], [b]) => a.localeCompare(b))));
}

/** The Deck tab for a native target, or null when Deck cannot show that kind. */
export function tabFromTarget(workspaceId: string, target: NativeTarget): Omit<Tab, "id"> | null {
  if (target.kind === "agent" && typeof target.agentId === "string") return { workspaceId, kind: "agent", ref: target.agentId };
  if (target.kind === "terminal" && typeof target.terminalId === "string") return { workspaceId, kind: "terminal", ref: target.terminalId };
  if (target.kind === "file" && typeof target.path === "string") return { workspaceId, kind: "file", ref: target.path };
  if (VIEW_KINDS.has(target.kind)) return { workspaceId, kind: "view", ref: canonical(target) };
  return null;
}

export function targetOfTab(tab: Tab): NativeTarget {
  if (tab.kind === "agent") return { kind: "agent", agentId: tab.ref };
  if (tab.kind === "terminal") return { kind: "terminal", terminalId: tab.ref };
  if (tab.kind === "file") return { kind: "file", path: tab.ref };
  return JSON.parse(tab.ref) as NativeTarget;
}
