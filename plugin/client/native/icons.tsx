// Project and provider icons drawn by Paseo itself (same as its sidebar). Falls back to generic icons.
import { Icon } from "@getpaseo/plugin/client/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { createContext, createElement as h, useContext, useMemo, type ReactNode } from "react";
import type { NativeApi } from "./bridge";

interface Scope { api: NativeApi | null; serverId: string; icons: Map<string, string | null> }
const IconScope = createContext<Scope>({ api: null, serverId: "", icons: new Map() });

export interface IconProject { id: string; rootPath: string }

function ProjectIconLoader({ api, serverId, projects, children }: { api: NativeApi; serverId: string; projects: IconProject[]; children: ReactNode }) {
  const targets = useMemo(
    () => projects.map((p) => ({ projectViewKey: p.id, serverId, projectId: p.id, iconWorkingDir: p.rootPath })),
    [projects, serverId],
  );
  const icons = api.internals.useProjectIcons({ projects: targets }) as Map<string, string | null>;
  return h(IconScope.Provider, { value: { api, serverId, icons } }, children);
}

/** Wrap a subtree that renders NativeProjectIcon / NativeProviderIcon. */
export function NativeIconScope({ api, serverId, projects, children }: { api: NativeApi | null; serverId: string; projects: IconProject[]; children: ReactNode }) {
  if (!api) return h(IconScope.Provider, { value: { api: null, serverId, icons: new Map() } }, children);
  const inner = api.internals.useProjectIcons
    ? h(ProjectIconLoader, { api, serverId, projects, children })
    : h(IconScope.Provider, { value: { api, serverId, icons: new Map() } }, children);
  return h(QueryClientProvider, { client: api.internals.queryClient }, inner);
}

export function NativeProjectIcon({ projectId, name, size, fallbackColor }: { projectId: string; name: string; size: number; fallbackColor: string }) {
  const { api, icons } = useContext(IconScope);
  const View = api?.internals.ProjectIconView;
  if (!View) return h(Icon, { name: "Folder", size, color: fallbackColor });
  return h(View, {
    iconDataUri: icons.get(projectId) ?? null,
    initial: (name.trim()[0] ?? "?").toUpperCase(),
    projectViewKey: projectId,
    size,
    textStyle: { fontSize: Math.round(size * 0.6), fontWeight: "600" },
  });
}

function ProviderIconInner({ api, serverId, provider, size, color }: { api: NativeApi; serverId: string; provider: string; size: number; color: string }) {
  const resolve = api.internals.useProviderIcons(serverId) as (p: string) => unknown;
  return h(resolve(provider) as never, { size, color });
}

export function NativeProviderIcon({ provider, size, color }: { provider: string; size: number; color: string }) {
  const { api, serverId } = useContext(IconScope);
  if (!api?.internals.useProviderIcons) return h(Icon, { name: "Bot", size, color });
  return h(ProviderIconInner, { api, serverId, provider, size, color });
}
