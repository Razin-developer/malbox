import type { Raster } from "./rasterize.js";

const ESC = "\x1b[";
const RESET = `${ESC}0m`;

const UPPER = "▀"; // top half only
const LOWER = "▄"; // bottom half only
const FULL  = "█"; // both halves
const EMPTY = " ";

const INK_THRESHOLD = 64; // alpha >= this counts as ink

/**
 * Convert RGBA pixels into ANSI half-blocks WITHOUT a background color.
 * Each terminal cell = 1 pixel column × 2 pixel rows. Per cell:
 *   - both transparent          → " "  (terminal bg shows through)
 *   - top ink, bot transparent  → "▀"  fg = top color
 *   - top transparent, bot ink  → "▄"  fg = bot color
 *   - both ink, same color      → "█"
 *   - both ink, different color → "▀"  fg = top, bg = bot
 *
 * Color escapes are coalesced (only re-emitted when they change).
 */
export function toHalfBlocks(raster: Raster): string {
  const { width: w, height: h, rgba } = raster;
  const rows = Math.floor(h / 2);
  const parts: string[] = [];

  const at = (x: number, y: number): [number, number, number, number] => {
    const i = (y * w + x) * 4;
    return [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]];
  };

  for (let r = 0; r < rows; r++) {
    let lastFg = "";
    let lastBg = "";
    let line = "";
    for (let x = 0; x < w; x++) {
      const top = at(x, r * 2);
      const bot = at(x, r * 2 + 1);
      const topInk = top[3] >= INK_THRESHOLD;
      const botInk = bot[3] >= INK_THRESHOLD;

      let ch: string;
      let fgColor = "";
      let bgColor = "";

      if (!topInk && !botInk) {
        ch = EMPTY;
        // Drop any active bg so the terminal default shows through.
        if (lastBg !== "") {
          line += `${ESC}49m`;
          lastBg = "";
        }
      } else if (topInk && !botInk) {
        ch = UPPER;
        fgColor = colorFg(top);
        if (lastBg !== "") {
          line += `${ESC}49m`;
          lastBg = "";
        }
      } else if (!topInk && botInk) {
        ch = LOWER;
        fgColor = colorFg(bot);
        if (lastBg !== "") {
          line += `${ESC}49m`;
          lastBg = "";
        }
      } else if (sameColor(top, bot)) {
        ch = FULL;
        fgColor = colorFg(top);
        if (lastBg !== "") {
          line += `${ESC}49m`;
          lastBg = "";
        }
      } else {
        ch = UPPER;
        fgColor = colorFg(top);
        bgColor = colorBg(bot);
      }

      if (fgColor && fgColor !== lastFg) {
        line += fgColor;
        lastFg = fgColor;
      }
      if (bgColor && bgColor !== lastBg) {
        line += bgColor;
        lastBg = bgColor;
      }
      line += ch;
    }
    parts.push(line + RESET);
  }
  return parts.join("\n");
}

function colorFg(p: [number, number, number, number]): string {
  return `${ESC}38;2;${p[0]};${p[1]};${p[2]}m`;
}
function colorBg(p: [number, number, number, number]): string {
  return `${ESC}48;2;${p[0]};${p[1]};${p[2]}m`;
}
function sameColor(a: [number, number, number, number], b: [number, number, number, number]): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}
