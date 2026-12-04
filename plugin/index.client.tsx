import type { PluginClientContext } from "@getpaseo/plugin/client";
import { AddDialog } from "./client/add-dialog";
import { registerCommands } from "./client/commands";
import { createDeckScreen } from "./client/deck-screen";
import { useDrag } from "./client/drag-layer";
import { messages } from "./client/messages";
import { DeckMarker, DeckSettings } from "./client/row-badge";
import { DeckSidebarItem } from "./client/sidebar-item";
import { PanelSplitLogo } from "./client/logo";

export default function contribute(client: PluginClientContext) {
  const DeckScreen = createDeckScreen({
    useDrag,
    renderAdd: ({ groupId, close, theme, api, serverId }) => (
      <AddDialog groupId={groupId} close={close} theme={theme} api={api} serverId={serverId} />
    ),
  });
  const cleanups = [
    client.addScreen({ id: "deck", title: messages.message("screenTitle"), Component: DeckScreen }),
    client.addSidebarHeaderItem({ id: "deck", title: messages.message("sidebarTitle"), Component: DeckSidebarItem }),
    client.addWorkspaceRowBadgeItem({
      id: "deck-marker",
      title: messages.message("markerTitle"),
      icon: PanelSplitLogo,
      Component: ({ workspaceId }) => <DeckMarker workspaceId={workspaceId} />,
    }),
    client.addSettingsScreen({ id: "preferences", title: messages.message("prefTitle"), icon: PanelSplitLogo, Component: DeckSettings }),
    registerCommands(client),
  ];
  return () => cleanups.forEach((c) => c());
}
