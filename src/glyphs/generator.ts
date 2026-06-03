import type { Cluster } from "../renderer/parser.js";
import { getCustomGlyph, getCustomStrip } from "./table.js";

/**
 * Procedural rounded-box glyph generator.
 *
 * Priority for each cluster:
 *   1. Custom body from CUSTOM_GLYPHS (keyed by base char)
 *   2. Procedural body (deterministic hash → variable-width rounded box)
 * Then for each combining mark:
 *   1. Custom strip from CUSTOM_STRIPS (reusable across all bodies)
 *   2. Default procedural strip (simple 3-row rounded design)
 *
 * All output uses only: ╭ ╮ ╰ ╯ ─ │   for procedural glyphs.
 * Hand-crafted entries in the table may use additional box chars.
 */

// Mark classification
const TOP_MARKS    = new Set(["ി", "ീ"]);
const BOTTOM_MARKS = new Set(["ു", "ൂ", "ൃ", "ൄ"]);
const LEFT_MARKS   = new Set(["െ", "േ", "ൈ"]);
const RIGHT_MARKS  = new Set(["ാ", "ം", "ഃ", "്", "ൗ"]);

const COMBINING_ALL = new Set<string>([
  ...TOP_MARKS, ...BOTTOM_MARKS, ...LEFT_MARKS, ...RIGHT_MARKS, "ൊ", "ോ", "ൌ", "്",
]);

const COMPOUND: Record<string, { left?: string; right?: string }> = {
  "ൊ": { left: "െ", right: "ാ" },
  "ോ": { left: "േ", right: "ാ" },
  "ൌ": { left: "െ", right: "ൗ" },
};

// ── Hash + PRNG ─────────────────────────────────────────────────────────────
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function lcg(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
}

// ── Geometry helpers ─────────────────────────────────────────────────────────
function cells(s: string): number {
  return Array.from(s).length;
}

function repeat(n: number, fn: (i: number) => string): string[] {
  return Array.from({ length: n }, (_, i) => fn(i));
}

// ── Default side strips (3 rows, rounded chars only) ─────────────────────────
function leadingStrip(mark: string): string[] {
  switch (mark) {
    case "െ":  return ["╭", "│", "╰"];
    case "േ":  return ["╭╮", "││", "╰╯"];
    case "ൈ":  return ["││", "││", "  "];
    default:   return [" ", " ", " "];
  }
}

function trailingStrip(mark: string): string[] {
  switch (mark) {
    case "ാ":  return ["╮", "│", "╯"];
    case "ം":  return ["  ", "╭╮", "╰╯"];
    case "ഃ":  return ["╭╮", "  ", "╭╮"];
    case "്":  return ["╮", " ", " "];
    case "ൗ":  return [" ╮", "╮│", "╯╯"];
    default:   return [" ", " ", " "];
  }
}

// ── Height-adaptive strip application ────────────────────────────────────────
/**
 * Pad `strip` (any height) to match `bodyH` rows, then concatenate with body.
 *
 * Alignment: center-bottom — extra space is split with the ceiling above and
 * the floor below, so the strip sits slightly in the lower half.  This matches
 * the visual position of the anusvara pendant in the hand-crafted "ളം" design.
 *
 * When the strip is taller than the body, the center slice is used instead.
 */
function applyStrip(
  body:  string[],
  strip: string[],
  side:  "left" | "right",
): string[] {
  const bH = body.length;
  const sH = strip.length;
  const sw = cells(strip[0] ?? "");
  const blank = " ".repeat(sw);

  let padded: string[];
  if (sH >= bH) {
    // Strip taller than body → take center slice
    const start = Math.floor((sH - bH) / 2);
    padded = strip.slice(start, start + bH);
  } else {
    // Strip shorter → pad (ceil above, floor below)
    const extra = bH - sH;
    const above = Math.ceil(extra / 2);
    const below = Math.floor(extra / 2);
    padded = [...repeat(above, () => blank), ...strip, ...repeat(below, () => blank)];
  }

  return side === "left"
    ? body.map((r, i) => padded[i] + r)
    : body.map((r, i) => r + padded[i]);
}

// ── Body (procedural rounded rectangle) ──────────────────────────────────────
function renderBody(cluster: Cluster): string[] {
  const text = cluster.text;
  const seed = hash(text);
  const rnd  = lcg(seed);

  const baseChars = Array.from(text).filter((c) => !COMBINING_ALL.has(c));
  const consonantCount = Math.max(1, baseChars.length);

  let W = 3 + (consonantCount - 1) + ((seed >> 0) & 1);
  W = Math.max(3, Math.min(7, W));

  const top = "╭" + "─".repeat(W - 2) + "╮";
  const bot = "╰" + "─".repeat(W - 2) + "╯";
  let mid   = "│" + " ".repeat(W - 2) + "│";

  if (W >= 5) {
    const decor = rnd() % 4;
    if (decor === 0) {
      const maxLen = Math.max(1, W - 4);
      const len    = 1 + (rnd() % maxLen);
      const start  = 2 + (rnd() % (W - 2 - len));
      mid = mid.slice(0, start) + "─".repeat(len) + mid.slice(start + len);
    } else if (decor === 1) {
      const pos = 2 + (rnd() % (W - 4));
      mid = mid.slice(0, pos) + "│" + mid.slice(pos + 1);
    }
  }

  return [top, mid, bot];
}

// ── Main API ─────────────────────────────────────────────────────────────────
export function generateGlyph(cluster: Cluster): string[] {
  if (!cluster.isMalayalam) {
    const ch = cluster.text;
    if (ch === " ") return [" ", " ", " "];
    return [" ", ch, " "];
  }

  // 1. Body — custom hand-crafted (by base char) or procedural fallback.
  const customBody = getCustomGlyph(cluster.base);
  let body: string[] = customBody ?? renderBody(cluster);

  // 2. Apply combining marks.
  //    Virama that forms a conjunct only widens the body; skip its strip.
  const viramaIsConjunct = /്[ഀ-ൿ]/.test(cluster.text);

  for (const m of cluster.marks) {
    if (m === "്" && viramaIsConjunct) continue;

    // Compound vowels (ൊ ോ ൌ) decompose into a left + right strip.
    const compound = COMPOUND[m];
    if (compound) {
      if (compound.left) {
        const s = getCustomStrip(compound.left) ?? leadingStrip(compound.left);
        body = applyStrip(body, s, "left");
      }
      if (compound.right) {
        const s = getCustomStrip(compound.right) ?? trailingStrip(compound.right);
        body = applyStrip(body, s, "right");
      }
      continue;
    }

    if (LEFT_MARKS.has(m)) {
      const s = getCustomStrip(m) ?? leadingStrip(m);
      body = applyStrip(body, s, "left");
    } else if (RIGHT_MARKS.has(m)) {
      const s = getCustomStrip(m) ?? trailingStrip(m);
      body = applyStrip(body, s, "right");
    }
  }

  const W = cells(body[0]);

  // 3. Top mark (ി ീ) — extra row above.
  const topMark = cluster.marks.find((m) => TOP_MARKS.has(m));
  if (topMark) {
    const hook = topMark === "ീ" ? "╮╮" : "╮";
    const pad  = Math.max(0, Math.floor((W - hook.length) / 2));
    body = [" ".repeat(pad) + hook + " ".repeat(W - pad - hook.length), ...body];
  }

  // 4. Bottom mark (ു ൂ ൃ ൄ) — extra row below.
  const botMark = cluster.marks.find((m) => BOTTOM_MARKS.has(m));
  if (botMark) {
    const hook = botMark === "ൂ" || botMark === "ൄ" ? "╰╰" : "╰";
    const pad  = Math.max(0, Math.floor((W - hook.length) / 2));
    body = [...body, " ".repeat(pad) + hook + " ".repeat(W - pad - hook.length)];
  }

  return body;
}

/** Vertically pad shorter blocks to the tallest block's height (centered). */
export function alignBlocks(blocks: string[][]): string[][] {
  const maxH = Math.max(...blocks.map((b) => b.length), 1);
  return blocks.map((b) => {
    if (b.length >= maxH) return b;
    const w     = cells(b[0] ?? " ");
    const blank = " ".repeat(w);
    const extra = maxH - b.length;
    const above = Math.floor(extra / 2);
    const below = extra - above;
    return [...repeat(above, () => blank), ...b, ...repeat(below, () => blank)];
  });
}
