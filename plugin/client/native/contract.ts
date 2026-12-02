// The Paseo internals Deck depends on. Verified against Paseo 0.18.2 (see docs/design/native-bridge.md).
export const REQUIRED_EXPORTS = [
  "WorkspacePaneContent",
  "buildWorkspacePaneContentModel",
  "ensurePanelsRegistered",
  "WorkspaceFocusProvider",
  "DiffDocumentWorkspaceCacheProvider",
  "WorkspaceComposerEditingSessionsProvider",
  "NewTabLauncherProvider",
  "SheetPaneHostProvider",
  "AssistantFileLinkResolverProvider",
  "ForgeShorthandProvider",
  "useSessionStore",
  "hasActiveOverlay",
  "getPanelInstanceAttributes",
  // The app QueryClient: native panels using react-query (e.g. Changes) need it, not the plugin's own client.
  "queryClient",
] as const;

/** Nice-to-have internals; Deck works without them. */
export const OPTIONAL_EXPORTS = ["ProjectIconView", "useProjectIcons", "useProviderIcons"] as const;

export const EXPORT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  hasActiveOverlay: ["hasActiveOverlay", "hasActiveWebOverlay"],
};

export type RequiredExport = (typeof REQUIRED_EXPORTS)[number];
export type OptionalExport = (typeof OPTIONAL_EXPORTS)[number];
