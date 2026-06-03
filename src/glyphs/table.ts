/**
 * Hand-crafted glyph table.
 *
 * CUSTOM_GLYPHS  — keyed by cluster.text (base char only, e.g. "മ").
 *                  The generator checks this for the body, then applies
 *                  any combining marks on top (via CUSTOM_STRIPS or defaults).
 *
 * CUSTOM_STRIPS  — keyed by combining-mark char (e.g. "ം", "ാ").
 *                  Reusable — attach to ANY body, custom or procedural.
 *                  Strips may be shorter than the body; the generator pads
 *                  them vertically (center-bottom alignment).
 *
 * Adding a new glyph body:
 *   • All rows must have the same character width.
 *   • Key = the base Malayalam character (single codepoint, NFC).
 *
 * Adding a new strip:
 *   • Key = the combining mark character (single codepoint, NFC).
 *   • The strip will be padded to match the body height automatically.
 */

// ── Glyph bodies ────────────────────────────────────────────────────────────

export const CUSTOM_GLYPHS: Readonly<Record<string, readonly string[]>> = {

  // ── മ  U+0D2E  MALAYALAM LETTER MA ──────────────────────────────────────
  "മ": [
    "╭────╮",
    "│    │",
    "│  ╭─┤",
    "│  │ │",
    "╰──┴─╯",
  ],

  // ── ല  U+0D32  MALAYALAM LETTER LA ──────────────────────────────────────
  "ല": [
    "╭───╮ ╷",
    "│   │ │",
    "├───╯ │",
    "│     │",
    "╰─────╯",
  ],

  // ── യ  U+0D2F  MALAYALAM LETTER YA ──────────────────────────────────────
  // Body only; "ാ" attaches via CUSTOM_STRIPS so "കാ", "ലാ" etc. also work.
  "യ": [
    "╭──┬──╮  ╷",
    "│  │  │  │",
    "│  │  │  │",
    "│  │  │  │",
    "╰──┴──┴──╯",
  ],

  // ── ള  U+0D33  MALAYALAM LETTER LLA ─────────────────────────────────────
  // Body only; "ം" attaches via CUSTOM_STRIPS so "കം", "നം" etc. also work.
  "ള": [
    "╭─────╮",
    "│╶─╮  │",
    "│  │ ╶┤",
    "╰──╯  │",
    "╭─────╯",
    "╰─────╴",
  ],

};

// ── Reusable combining-mark strips ──────────────────────────────────────────

export const CUSTOM_STRIPS: Readonly<Record<string, readonly string[]>> = {

  // ── ാ  U+0D3E  MALAYALAM VOWEL SIGN AA ──────────────────────────────────
  // Right-side stem; height matches the 5-row letter bodies above.
  // Automatically padded when used with 3-row procedural bodies.
  "ാ": [
    "╶──╮",
    "   │",
    "   │",
    "   │",
    "╶──╯",
  ],

  // ── ം  U+0D02  MALAYALAM SIGN ANUSVARA ───────────────────────────────────
  // Small pendant box, right-side.  3 rows — padded to body height.
  "ം": [
    " ╭───╮",
    " │   │",
    " ╰───╯",
  ],

};

// ── Lookup helpers ───────────────────────────────────────────────────────────

/**
 * Return the custom body glyph for a cluster's BASE character, or null.
 * Only looks up by base (single char); combined-cluster keys are gone —
 * marks are applied separately via getCustomStrip().
 */
export function getCustomGlyph(base: string | null): string[] | null {
  if (!base) return null;
  const g = CUSTOM_GLYPHS[base];
  return g ? (g as string[]) : null;
}

/**
 * Return the custom strip for a combining mark, or null.
 * The caller is responsible for padding the strip to the body height.
 */
export function getCustomStrip(mark: string): string[] | null {
  const s = CUSTOM_STRIPS[mark];
  return s ? (s as string[]) : null;
}
