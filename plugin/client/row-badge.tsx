import {
  useSettings,
  useTranslation,
  type PluginSurfaceProps,
} from "@getpaseo/plugin/client";
import {
  SettingsCard,
  SettingsRow,
  SettingsSection,
  SettingsSwitch,
  WorkspaceRowBadge,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { MessageKey } from "../shared/i18n";
import {
  CUSTOMIZABLE_ACTIONS,
  comboFromEvent,
  formatCombo,
  validateCombo,
  type CustomizableAction,
  type KeyInput,
} from "../shared/shortcuts";
import { useBindingsSync } from "./bindings";
import { preferenceSettings } from "../shared/settings";
import { decksContainingWorkspace } from "../shared/split-tree";
import { messages } from "./messages";
import { PanelSplitLogo } from "./logo";
import { useDeckState } from "./use-deck-state";

/** Names the Panels a workspace is in, behind the Panel Split mark; the full list is in its accessibility label. */
export function DeckMarker({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation(messages);
  const prefs = useSettings(preferenceSettings);
  const { state } = useDeckState();
  const names = decksContainingWorkspace(state, workspaceId);
  const show = prefs.status !== "ready" || prefs.values.showWorkspaceMarker;
  if (!show || names.length === 0) return null;
  return (
    <WorkspaceRowBadge
      icon={PanelSplitLogo}
      label={names.length <= 2 ? names.join(", ") : `${names[0]} +${names.length - 1}`}
      tone="muted"
      accessibilityLabel={t("markerLabel", { names: names.join(", ") })}
    />
  );
}

declare const window:
  | {
      addEventListener(
        t: "keydown",
        f: (
          e: KeyInput & { preventDefault(): void; stopPropagation(): void },
        ) => void,
        c: boolean,
      ): void;
      removeEventListener(
        t: "keydown",
        f: (e: never) => void,
        c: boolean,
      ): void;
    }
  | undefined;

const ACTION_LABEL: Record<CustomizableAction, MessageKey> = {
  "split.right": "cmdSplitRight",
  "split.down": "cmdSplitDown",
  "focus.left": "cmdFocusLeft",
  "focus.right": "cmdFocusRight",
  "focus.up": "cmdFocusUp",
  "focus.down": "cmdFocusDown",
  "add.open": "cmdAddOpen",
  "group.maximize": "cmdGroupMaximize",
  "tab.close": "cmdTabClose",
  "tab.next": "cmdTabNext",
  "tab.prev": "cmdTabPrev",
};
const ERROR_LABEL = {
  noModifier: "prefErrNoModifier",
  paseo: "prefErrPaseo",
  taken: "prefErrTaken",
} as const;

function Shortcuts({ theme }: { theme: PluginSurfaceProps["theme"] }) {
  const { t: translate } = useTranslation(messages);
  const t = translate as (k: MessageKey) => string;
  const prefs = useSettings(preferenceSettings);
  const bindings = useBindingsSync();
  const [recording, setRecording] = useState<CustomizableAction | null>(null);
  const [error, setError] = useState<{
    action: CustomizableAction;
    key: MessageKey;
  } | null>(null);
  const save = (action: CustomizableAction, combo: string | null) => {
    if (prefs.status !== "ready") return;
    const next = { ...prefs.values.bindings };
    if (combo) next[action] = combo;
    else delete next[action];
    void prefs.save({ ...prefs.values, bindings: next }, prefs.revision);
  };

  useEffect(() => {
    if (!recording || typeof window === "undefined") return;
    const onKey = (
      e: KeyInput & { preventDefault(): void; stopPropagation(): void },
    ) => {
      e.preventDefault();
      e.stopPropagation(); // keep Paseo's own shortcuts from firing while recording
      if (e.code === "Escape") return setRecording(null);
      const combo = comboFromEvent(e);
      if (!combo) return;
      const problem = validateCombo(combo, recording, bindings);
      if (problem)
        return setError({ action: recording, key: ERROR_LABEL[problem] });
      setError(null);
      setRecording(null);
      save(recording, combo);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey as never, true);
  }, [recording, bindings, prefs]);

  const link = (
    label: string,
    onPress: () => void,
    color = theme.colors.accent,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ paddingHorizontal: 6, paddingVertical: 2 }}
    >
      <Text style={{ color, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
  return (
    <SettingsSection
      title={t("prefShortcuts")}
      info={
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>
          {t("prefShortcutsHint")}
        </Text>
      }
    >
      <SettingsCard>
        {CUSTOMIZABLE_ACTIONS.map((action) => {
          const combo = bindings.find((b) => b.action === action)?.combo ?? "";
          const custom =
            prefs.status === "ready" && !!prefs.values.bindings[action];
          const isRec = recording === action;
          return (
            <SettingsRow
              key={action}
              label={t(ACTION_LABEL[action]).replace(/^Panel: /, "")}
              error={error?.action === action ? t(error.key) : null}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Text
                  style={{
                    color: isRec
                      ? theme.colors.accent
                      : theme.colors.foreground,
                    fontSize: 13,
                    minWidth: 60,
                    textAlign: "right",
                  }}
                >
                  {isRec ? t("prefPressKeys") : formatCombo(combo)}
                </Text>
                {isRec
                  ? link(
                      t("cancel"),
                      () => setRecording(null),
                      theme.colors.foregroundMuted,
                    )
                  : link(t("prefChange"), () => {
                      setError(null);
                      setRecording(action);
                    })}
                {custom && !isRec
                  ? link(
                      t("prefReset"),
                      () => save(action, null),
                      theme.colors.foregroundMuted,
                    )
                  : null}
              </View>
            </SettingsRow>
          );
        })}
      </SettingsCard>
    </SettingsSection>
  );
}

export function DeckSettings({ theme }: PluginSurfaceProps) {
  const { t } = useTranslation(messages);
  const prefs = useSettings(preferenceSettings);
  return (
    <>
      <SettingsSection title={t("prefTitle")}>
        <SettingsCard>
          <SettingsSwitch
            label={t("prefShowMarker")}
            value={
              prefs.status === "ready" ? prefs.values.showWorkspaceMarker : true
            }
            disabled={prefs.status !== "ready"}
            onValueChange={(showWorkspaceMarker) => {
              if (prefs.status === "ready")
                void prefs.save(
                  { ...prefs.values, showWorkspaceMarker },
                  prefs.revision,
                );
            }}
          />
        </SettingsCard>
      </SettingsSection>
      <Shortcuts theme={theme} />
    </>
  );
}
