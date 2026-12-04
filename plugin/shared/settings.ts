import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { emptyState, type DeckState, type Node } from "./model.ts";

const TabSchema = z.object({
  id: z.string(),
  workspaceId: z.string(),
  kind: z.enum(["agent", "terminal", "file", "view"]),
  ref: z.string(),
  title: z.string().optional(),
});

const NodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.union([
    z.object({
      type: z.literal("group"),
      id: z.string(),
      tabs: z.array(TabSchema),
      activeTabId: z.string().nullable(),
    }),
    z.object({
      type: z.literal("split"),
      dir: z.enum(["row", "col"]),
      children: z.array(NodeSchema).min(2),
      sizes: z.array(z.number()),
    }),
  ]),
);

const DeckStateSchema = z.object({
  version: z.literal(1),
  decks: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        root: NodeSchema,
        focusedGroupId: z.string(),
        maximizedGroupId: z.string().nullable(),
      }),
    )
    .min(1),
  activeDeckId: z.string(),
});

/** The layout is validated by `parseDeckState`, so a bad document never locks the setting. */
export const deckSettings = defineSettings({
  id: "decks",
  scope: "device",
  version: 1,
  schema: z.object({ state: z.unknown().default(null) }),
});

export const preferenceSettings = defineSettings({
  id: "preferences",
  scope: "device",
  version: 1,
  schema: z.object({
    showWorkspaceMarker: z.boolean().default(true),
    /** action → combo, e.g. { "split.right": "Ctrl+Shift+J" } */
    bindings: z.record(z.string(), z.string()).default({}),
  }),
});

export function parseDeckState(raw: unknown): DeckState {
  const parsed = DeckStateSchema.safeParse(raw);
  if (!parsed.success) return emptyState("Panel 1");
  const state = parsed.data as DeckState;
  return state.decks.some((d) => d.id === state.activeDeckId)
    ? state
    : { ...state, activeDeckId: state.decks[0].id };
}

/** Settings values must be strict JSON; optional fields set to undefined would fail the save. */
export function toStorable(state: DeckState): unknown {
  return JSON.parse(JSON.stringify(state));
}
