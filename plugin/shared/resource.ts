import type { Tab } from "./model.ts";

export interface ResourceFacts {
  hydrated: boolean;
  workspaceExists: boolean;
}

/**
 * Only a missing workspace is proof a tab is gone. Agent/terminal lists load asynchronously (and empty on
 * reconnect), so their absence is not; the native panels render their own not-found state instead.
 */
export function resolveTabResource(_tab: Tab, f: ResourceFacts): "ok" | "unavailable" | "loading" {
  if (!f.hydrated) return "loading";
  return f.workspaceExists ? "ok" : "unavailable";
}
