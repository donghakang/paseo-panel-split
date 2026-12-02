// Locates Metro modules in a production bundle by the names they export.

function moduleStart(source: string, at: number): number {
  const i = source.lastIndexOf("\n__d(", at);
  if (i >= 0) return i + 1;
  return source.startsWith("__d(") ? 0 : -1;
}

export function findModuleId(source: string, exportName: string): number | null {
  for (const pattern of [`.${exportName}=`, `"${exportName}"`]) {
    let at = source.indexOf(pattern);
    while (at !== -1) {
      const begin = moduleStart(source, at);
      if (begin >= 0) {
        const next = source.indexOf("\n__d(", at);
        const segment = source.slice(begin, next < 0 ? undefined : next);
        const match = segment.match(/},(\d+),\[[\d,]*\]\);?\s*$/);
        if (match) return Number(match[1]);
      }
      at = source.indexOf(pattern, at + pattern.length);
    }
  }
  return null;
}

/** `aliases[name]` lists export names to try for `name`, e.g. across Paseo renames. */
export function resolveContract(
  source: string,
  required: readonly string[],
  aliases: Readonly<Record<string, readonly string[]>> = {},
): { ids: Record<string, number>; missing: string[]; names?: Record<string, string> } {
  const ids: Record<string, number> = {};
  const names: Record<string, string> = {};
  const missing: string[] = [];
  for (const name of required) {
    const candidates = aliases[name] ?? [name];
    const hit = candidates
      .map((candidate) => ({ candidate, id: findModuleId(source, candidate) }))
      .find((x) => x.id !== null);
    if (!hit) missing.push(name);
    else {
      ids[name] = hit.id!;
      if (hit.candidate !== name) names[name] = hit.candidate;
    }
  }
  return Object.keys(names).length ? { ids, missing, names } : { ids, missing };
}
