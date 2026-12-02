// The only module that reads Paseo internals. Everything else uses NativeApi.
import { useEffect, useState } from "react";
import { resolveContract } from "../../shared/metro";
import {
  EXPORT_ALIASES,
  OPTIONAL_EXPORTS,
  REQUIRED_EXPORTS,
  type OptionalExport,
  type RequiredExport,
} from "./contract";

declare const document: { scripts: ArrayLike<{ src: string }> } | undefined;
declare const window: { __r?: (id: number) => Record<string, unknown> } | undefined;
declare function fetch(url: string): Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

// shortcut: internals are untyped at the boundary; NativeApi below is the typed surface.
type Internals = Record<RequiredExport, any> & Partial<Record<OptionalExport, any>>;

export interface NativeApi {
  internals: Internals;
  setVisibleAgents(serverId: string, ownerKey: string, agentIds: readonly string[]): void;
  isOverlayOpen(): boolean;
  isTabModified(serverId: string, workspaceId: string, tabId: string): boolean;
}

export type BridgeStatus =
  | { ok: true; api: NativeApi }
  | { ok: false; missing: string[]; error?: string };

function bundleUrl(): string | null {
  if (typeof document === "undefined") return null;
  return (
    Array.from(document.scripts)
      .map((s) => s.src)
      .find((src) => /\/_expo\/static\/js\/web\/index-[^/]+\.js/.test(src)) ?? null
  );
}

async function load(): Promise<BridgeStatus> {
  const url = bundleUrl();
  const req = typeof window === "undefined" ? undefined : window.__r;
  if (!url || !req) return { ok: false, missing: [], error: "native bundle not reachable on this platform" };
  const response = await fetch(url);
  if (!response.ok) return { ok: false, missing: [], error: `bundle fetch failed (${response.status})` };
  const source = await response.text();
  const required = resolveContract(source, REQUIRED_EXPORTS, EXPORT_ALIASES);
  const optional = resolveContract(source, OPTIONAL_EXPORTS, EXPORT_ALIASES);
  const read = (ids: Record<string, number>, names: Record<string, string> | undefined, name: string) =>
    req(ids[name])?.[names?.[name] ?? name];
  const internals: Record<string, unknown> = {};
  const missing = [...required.missing];
  for (const name of REQUIRED_EXPORTS) {
    if (!(name in required.ids)) continue;
    const value = read(required.ids, required.names, name);
    if (value === undefined) missing.push(name);
    else internals[name] = value;
  }
  for (const name of OPTIONAL_EXPORTS) {
    if (name in optional.ids) internals[name] = read(optional.ids, optional.names, name);
  }
  if (typeof (internals.queryClient as { getQueryCache?: unknown } | undefined)?.getQueryCache !== "function") {
    if (!missing.includes("queryClient")) missing.push("queryClient");
  }
  if (missing.length) return { ok: false, missing };
  return { ok: true, api: createApi(internals as Internals) };
}

function createApi(internals: Internals): NativeApi {
  internals.ensurePanelsRegistered();
  return {
    internals,
    setVisibleAgents(serverId, ownerKey, agentIds) {
      const sync = internals.useSessionStore.getState().sessions[serverId]?.viewedTimelineSync;
      sync?.replaceVisibleAgentIds(ownerKey, [...agentIds]);
    },
    isOverlayOpen: () => Boolean(internals.hasActiveOverlay()),
    isTabModified: (serverId, workspaceId, tabId) =>
      Boolean(internals.getPanelInstanceAttributes({ serverId, workspaceId, tabId })?.modified),
  };
}

let pending: Promise<BridgeStatus> | null = null;

function loadBridge(): Promise<BridgeStatus> {
  pending ??= load()
    .catch((e: unknown): BridgeStatus => ({ ok: false, missing: [], error: String(e) }))
    .then((status) => {
      if (!status.ok) console.warn("[panel-split] native panels unavailable", status.missing, status.error ?? "");
      return status;
    });
  return pending;
}

export function useBridge(): BridgeStatus | "loading" {
  const [status, setStatus] = useState<BridgeStatus | "loading">("loading");
  useEffect(() => {
    let live = true;
    loadBridge().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}
