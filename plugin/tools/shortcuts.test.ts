import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_BINDINGS, matchShortcut, PASEO_DIGIT_FAMILIES, PASEO_RESERVED as PASEO } from "../shared/shortcuts.ts";

const key = (over: Partial<Parameters<typeof matchShortcut>[0]>) => ({
  key: "", code: "", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...over,
});
const active = { deckActive: true, overlayOpen: false };

test("Ctrl+2 switches to deck 2", () => {
  assert.deepEqual(matchShortcut(key({ key: "2", code: "Digit2", ctrlKey: true }), active), { action: "deck.switch", arg: 2 });
});

test("Cmd+Alt+ArrowRight focuses right", () => {
  assert.deepEqual(matchShortcut(key({ key: "ArrowRight", code: "ArrowRight", metaKey: true, altKey: true }), active), { action: "focus.right" });
});

test("Cmd+Alt+Backslash splits right even when Alt changes the key", () => {
  assert.deepEqual(matchShortcut(key({ key: "«", code: "Backslash", metaKey: true, altKey: true }), active), { action: "split.right" });
});

test("extra modifiers do not match", () => {
  assert.equal(matchShortcut(key({ key: "2", code: "Digit2", ctrlKey: true, shiftKey: true }), active), null);
});

test("nothing fires while an overlay is open or the deck is not active", () => {
  for (const b of DEFAULT_BINDINGS) {
    const e = comboEvent(b.combo);
    assert.equal(matchShortcut(e, { deckActive: true, overlayOpen: true }), null, b.combo);
    assert.equal(matchShortcut(e, { deckActive: false, overlayOpen: false }), null, b.combo);
    assert.notEqual(matchShortcut(e, active), null, b.combo);
  }
});


test("no default binding collides with Paseo's own shortcuts (Cmd+W excluded on purpose)", () => {
  for (const b of DEFAULT_BINDINGS) {
    if (b.combo === "Cmd+W") continue;
    assert.ok(!PASEO.includes(b.combo), b.combo);
    const digit = b.combo.match(/^(.*\+)\d$/);
    if (digit) assert.ok(!PASEO_DIGIT_FAMILIES.includes(digit[1]), b.combo);
  }
});

function comboEvent(combo: string) {
  const parts = combo.split("+");
  const last = parts[parts.length - 1] === "" ? "+" : parts[parts.length - 1];
  const named: Record<string, string> = { "\\": "Backslash", "-": "Minus", "[": "BracketLeft", "]": "BracketRight" };
  const code = /^\d$/.test(last) ? `Digit${last}` : named[last] ?? (last.length === 1 ? `Key${last.toUpperCase()}` : last);
  return key({
    key: last, code,
    metaKey: parts.includes("Cmd"), ctrlKey: parts.includes("Ctrl"),
    altKey: parts.includes("Alt"), shiftKey: parts.includes("Shift"),
  });
}

