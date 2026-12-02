import type { PluginTheme } from "@getpaseo/plugin";
import { createContext, useContext } from "react";
import type { Deck, Tab } from "../shared/model";
import type { MessageKey } from "../shared/i18n";
import type { NativeApi } from "./native/bridge";
import type { NativeTarget } from "../shared/targets";

export interface DeckContextValue {
  api: NativeApi;
  serverId: string;
  theme: PluginTheme;
  deck: Deck;
  t(key: MessageKey, args?: Record<string, string | number>): string;
  requestClose(tab: Tab): void;
  openAdd(groupId: string): void;
  openTarget(groupId: string, workspaceId: string, target: NativeTarget, side: boolean): void;
  retarget(tabId: string, workspaceId: string, target: NativeTarget): void;
  /** False for the hidden copies Paseo keeps of previously visited screens. */
  isVisible(): boolean;
}

export const DeckContext = createContext<DeckContextValue | null>(null);

export function useDeck(): DeckContextValue {
  const value = useContext(DeckContext);
  if (!value) throw new Error("DeckContext missing");
  return value;
}
