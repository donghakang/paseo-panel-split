import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CUSTOMIZABLE_ACTIONS,
  comboFromEvent,
  formatCombo,
  matchShortcut,
  resolveBindings,
  validateCombo,
} from "../shared/shortcuts.ts";

const ev = (o: Partial<{ key: string; code: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean }>) => ({
  key: "", code: "", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...o,
});
const active = { deckActive: true, overlayOpen: false };

test("comboFromEvent builds a combo from the physical key", () => {
  assert.equal(comboFromEvent(ev({ code: "Backslash", key: "«", metaKey: true, altKey: true })), "Cmd+Alt+\\");
  assert.equal(comboFromEvent(ev({ code: "KeyJ", key: "j", ctrlKey: true, shiftKey: true })), "Ctrl+Shift+J");
  assert.equal(comboFromEvent(ev({ code: "ArrowLeft", key: "ArrowLeft", metaKey: true })), "Cmd+ArrowLeft");
  assert.equal(comboFromEvent(ev({ code: "Digit3", key: "3", altKey: true })), "Alt+3");
  assert.equal(comboFromEvent(ev({ code: "MetaLeft", key: "Meta", metaKey: true })), null, "modifier alone");
});

test("formatCombo shows macOS symbols", () => {
  assert.equal(formatCombo("Cmd+Alt+\\"), "⌘⌥\\");
  assert.equal(formatCombo("Ctrl+Shift+J"), "⌃⇧J");
  assert.equal(formatCombo("Cmd+Alt+ArrowLeft"), "⌘⌥←");
  assert.equal(formatCombo("Cmd+Alt+Enter"), "⌘⌥↩");
});

test("resolveBindings applies overrides only to customizable actions", () => {
  const b = resolveBindings({ "split.right": "Ctrl+Shift+J", "deck.switch": "Cmd+1", nope: "Cmd+Y" } as Record<string, string>);
  assert.equal(b.find((x) => x.action === "split.right")!.combo, "Ctrl+Shift+J");
  assert.equal(b.filter((x) => x.action === "deck.switch").length, 9);
  assert.equal(b.find((x) => x.action === "deck.switch" && x.arg === 1)!.combo, "Ctrl+1");
  assert.deepEqual(matchShortcut(ev({ code: "KeyJ", ctrlKey: true, shiftKey: true }), active, b), { action: "split.right" });
  assert.equal(matchShortcut(ev({ code: "Backslash", metaKey: true, altKey: true }), active, b), null, "old key no longer fires");
});

test("validateCombo rejects keys without a modifier, Paseo's own keys and keys used by another Deck command", () => {
  const b = resolveBindings({});
  assert.equal(validateCombo("J", "split.right", b), "noModifier");
  assert.equal(validateCombo("Cmd+K", "split.right", b), "paseo");
  assert.equal(validateCombo("Cmd+3", "split.right", b), "paseo");
  assert.equal(validateCombo("Cmd+Alt+N", "split.right", b), "taken");
  assert.equal(validateCombo("Cmd+Alt+\\", "split.right", b), null, "its own current key is fine");
  assert.equal(validateCombo("Ctrl+Shift+J", "split.right", b), null);
  assert.equal(validateCombo("Ctrl+4", "split.right", b), "taken", "Deck switch keys are reserved");
});

test("customizable actions exclude deck.switch and include next/previous tab", () => {
  assert.ok(!CUSTOMIZABLE_ACTIONS.includes("deck.switch" as never));
  assert.equal(CUSTOMIZABLE_ACTIONS.length, 11);
});

test("Cmd+Alt+] / Cmd+Alt+[ switch to the next / previous tab", () => {
  assert.deepEqual(matchShortcut(ev({ code: "BracketRight", metaKey: true, altKey: true }), active), { action: "tab.next" });
  assert.deepEqual(matchShortcut(ev({ code: "BracketLeft", metaKey: true, altKey: true }), active), { action: "tab.prev" });
});
