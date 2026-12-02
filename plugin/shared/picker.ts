export type Indicator = "needs_input" | "failed" | "running" | "attention" | "done";

export interface PickerProject { id: string; name: string }
export interface PickerWorkspace { id: string; projectId: string; title: string; branch: string | null; indicator: Indicator }
export interface PickerNode extends PickerProject { workspaces: PickerWorkspace[] }

const PRIORITY: Indicator[] = ["needs_input", "failed", "running", "attention", "done"];

/** Projects in sidebar order (case-insensitive name) with their workspaces, filtered by `query`. */
export function buildTree(projects: PickerProject[], workspaces: PickerWorkspace[], query: string): PickerNode[] {
  const q = query.trim().toLowerCase();
  const has = (s: string | null) => !!s && s.toLowerCase().includes(q);
  return [...projects]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
    .map((p) => {
      const own = workspaces.filter((w) => w.projectId === p.id);
      if (!q || has(p.name)) return { ...p, workspaces: own };
      return { ...p, workspaces: own.filter((w) => has(w.title) || has(w.branch)) };
    })
    .filter((p) => !q || has(p.name) || p.workspaces.length > 0);
}

export function projectIndicator(workspaces: Pick<PickerWorkspace, "indicator">[]): Indicator | null {
  for (const level of PRIORITY) if (workspaces.some((w) => w.indicator === level)) return level;
  return null;
}
