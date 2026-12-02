export type ShortcutAction =
  | "deck.switch"
  | "focus.left" | "focus.right" | "focus.up" | "focus.down"
  | "split.right" | "split.down"
  | "tab.close" | "tab.next" | "tab.prev"
  | "add.open"
  | "group.maximize";

export interface Binding { action: ShortcutAction; combo: string; arg?: number }

export const DEFAULT_BINDINGS: Binding[] = [
  ...Array.from({ length: 9 }, (_, i) => ({ action: "deck.switch" as const, combo: `Ctrl+${i + 1}`, arg: i + 1 })),
  { action: "focus.left", combo: "Cmd+Alt+ArrowLeft" },
  { action: "focus.right", combo: "Cmd+Alt+ArrowRight" },
  { action: "focus.up", combo: "Cmd+Alt+ArrowUp" },
  { action: "focus.down", combo: "Cmd+Alt+ArrowDown" },
  { action: "split.right", combo: "Cmd+Alt+\\" },
  { action: "split.down", combo: "Cmd+Alt+-" },
  { action: "tab.close", combo: "Cmd+W" },
  { action: "tab.next", combo: "Cmd+Alt+]" },
  { action: "tab.prev", combo: "Cmd+Alt+[" },
  { action: "add.open", combo: "Cmd+Alt+N" },
  { action: "group.maximize", combo: "Cmd+Alt+Enter" },
];

export interface KeyInput {
  key: string; code: string;
  metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean;
}

const PUNCTUATION: Record<string, string> = {
  "\\": "Backslash", "-": "Minus", "]": "BracketRight", "[": "BracketLeft",
  ",": "Comma", ".": "Period", "/": "Slash", "`": "Backquote", "=": "Equal", ";": "Semicolon",
};

function codeFor(token: string): string {
  if (/^\d$/.test(token)) return `Digit${token}`;
  if (PUNCTUATION[token]) return PUNCTUATION[token];
  if (token.length === 1) return `Key${token.toUpperCase()}`;
  return token;
}

interface Parsed { code: string; meta: boolean; ctrl: boolean; alt: boolean; shift: boolean }

function parse(combo: string): Parsed {
  const parts = combo.split("+");
  const last = parts.pop() || "+";
  return {
    code: codeFor(last),
    meta: parts.includes("Cmd"), ctrl: parts.includes("Ctrl"),
    alt: parts.includes("Alt"), shift: parts.includes("Shift"),
  };
}

const parsedCache = new WeakMap<readonly Binding[], Array<{ b: Binding; p: Parsed }>>();
function parsedOf(bindings: readonly Binding[]) {
  let v = parsedCache.get(bindings);
  if (!v) parsedCache.set(bindings, (v = bindings.map((b) => ({ b, p: parse(b.combo) }))));
  return v;
}

/** Matches by physical key code, because Option on macOS changes `key`. */
export function matchShortcut(
  e: KeyInput,
  ctx: { deckActive: boolean; overlayOpen: boolean },
  bindings: readonly Binding[] = DEFAULT_BINDINGS,
): { action: ShortcutAction; arg?: number } | null {
  if (!ctx.deckActive || ctx.overlayOpen) return null;
  for (const { b, p } of parsedOf(bindings)) {
    if (
      p.code === e.code && p.meta === e.metaKey && p.ctrl === e.ctrlKey &&
      p.alt === e.altKey && p.shift === e.shiftKey
    ) {
      return b.arg === undefined ? { action: b.action } : { action: b.action, arg: b.arg };
    }
  }
  return null;
}

/** Paseo 0.18.2 macOS defaults (packages/app/src/keyboard/keyboard-shortcuts.ts). Cmd+W is left to Deck on purpose. */
export const PASEO_RESERVED = ["Alt+Shift+W", "Alt+Shift+[", "Alt+Shift+]", "Alt+[", "Alt+]", "Cmd+,", "Cmd+.",
  "Cmd+Alt+Shift+ArrowDown", "Cmd+Alt+Shift+ArrowLeft", "Cmd+Alt+Shift+ArrowRight", "Cmd+Alt+Shift+ArrowUp",
  "Cmd+Alt+T", "Cmd+B", "Cmd+D", "Cmd+E", "Cmd+K", "Cmd+L", "Cmd+N", "Cmd+O", "Cmd+P", "Cmd+Shift+A",
  "Cmd+Shift+ArrowDown", "Cmd+Shift+ArrowLeft", "Cmd+Shift+ArrowRight", "Cmd+Shift+ArrowUp", "Cmd+Shift+B",
  "Cmd+Shift+Backspace", "Cmd+Shift+D", "Cmd+Shift+E", "Cmd+Shift+F", "Cmd+Shift+G", "Cmd+Shift+P",
  "Cmd+Shift+T", "Cmd+Shift+W", "Cmd+Shift+[", "Cmd+Shift+\\", "Cmd+Shift+]", "Cmd+T", "Cmd+Z", "Cmd+[",
  "Cmd+\\", "Cmd+]", "Cmd+Q", "Cmd+C", "Cmd+V", "Cmd+X", "Cmd+A", "Cmd+R"];
/** Paseo claims every digit for these modifier families. */
export const PASEO_DIGIT_FAMILIES = ["Alt+", "Alt+Shift+", "Cmd+", "Cmd+Alt+"];

export const CUSTOMIZABLE_ACTIONS = [
  "split.right", "split.down", "focus.left", "focus.right", "focus.up", "focus.down",
  "add.open", "group.maximize", "tab.close", "tab.next", "tab.prev",
] as const satisfies readonly ShortcutAction[];
export type CustomizableAction = (typeof CUSTOMIZABLE_ACTIONS)[number];

/** Defaults with the user's overrides for customizable actions; Deck switching stays ⌃1–9. */
export function resolveBindings(overrides: Readonly<Record<string, string>>): Binding[] {
  return DEFAULT_BINDINGS.map((b) => {
    const o = (CUSTOMIZABLE_ACTIONS as readonly string[]).includes(b.action) ? overrides[b.action] : undefined;
    return o ? { ...b, combo: o } : b;
  });
}

const TOKEN_OF_CODE: Record<string, string> = Object.fromEntries(Object.entries(PUNCTUATION).map(([t, c]) => [c, t]));
const MODIFIER_CODES = /^(Meta|Control|Alt|Shift|OS)(Left|Right)?$/;

/** The combo a key press means, or null for a bare modifier. */
export function comboFromEvent(e: KeyInput): string | null {
  if (MODIFIER_CODES.test(e.code)) return null;
  let token = e.code;
  if (/^Key[A-Z]$/.test(e.code)) token = e.code.slice(3);
  else if (/^Digit\d$/.test(e.code)) token = e.code.slice(5);
  else if (TOKEN_OF_CODE[e.code]) token = TOKEN_OF_CODE[e.code];
  const mods = [e.metaKey && "Cmd", e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift"].filter(Boolean);
  return [...mods, token].join("+");
}

const SYMBOL: Record<string, string> = {
  Cmd: "⌘", Ctrl: "⌃", Alt: "⌥", Shift: "⇧", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓",
  Enter: "↩", Backspace: "⌫", Escape: "⎋", Tab: "⇥", Space: "␣",
};

export function formatCombo(combo: string): string {
  const parts = combo.split("+");
  const last = parts.pop() || "+";
  return [...parts, last].map((p) => SYMBOL[p] ?? p).join("");
}

const sameCombo = (a: string, b: string) => {
  const x = parse(a), y = parse(b);
  return x.code === y.code && x.meta === y.meta && x.ctrl === y.ctrl && x.alt === y.alt && x.shift === y.shift;
};

/** Why `combo` can't be used for `action`, or null when it can. */
export function validateCombo(combo: string, action: ShortcutAction, bindings: readonly Binding[]): "noModifier" | "paseo" | "taken" | null {
  const p = parse(combo);
  if (!p.meta && !p.ctrl && !p.alt) return "noModifier";
  const digit = combo.match(/^(.*\+)\d$/);
  if (PASEO_RESERVED.some((r) => sameCombo(r, combo)) || (digit && PASEO_DIGIT_FAMILIES.some((f) => sameCombo(f + "1", digit[1] + "1")))) return "paseo";
  if (bindings.some((b) => b.action !== action && sameCombo(b.combo, combo))) return "taken";
  return null;
}
