// Agents whose tabs currently show "running"; read when closing a tab.
const busy = new Set<string>();

export function setAgentBusy(agentId: string, value: boolean): void {
  if (value) busy.add(agentId);
  else busy.delete(agentId);
}

export const isAgentBusy = (agentId: string): boolean => busy.has(agentId);
