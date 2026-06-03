import { segment } from "./parser.js";
import { generateGlyph, alignBlocks } from "../glyphs/generator.js";
import { THEMES, fg, reset, bold as boldSeq } from "./themes.js";
import { normalize } from "./textUtils.js";
import { DEFAULTS, type RenderOptions } from "../types.js";

/**
 * Render a Malayalam (or mixed) string as a row of rounded box-drawing glyphs.
 *
 * Output uses ONLY: ╭ ╮ ╰ ╯ ─ │   (plus space)
 * Each Malayalam grapheme cluster becomes its own individual rounded box.
 * Non-Malayalam characters are inlined between boxes unchanged.
 *
 * Returns a multi-line ANSI string ready to print to stdout.
 */
export function renderMalbox(
  input: string,
  options: Partial<RenderOptions> = {},
): string {
  const opts: RenderOptions = { ...DEFAULTS, ...options };

  const text    = normalize(input.trim());
  const clusters = segment(text);

  // Generate a glyph block for every cluster.
  const blocks = clusters.map((c) => generateGlyph(c));

  // Pad all blocks to the same height (centered vertically).
  const aligned = alignBlocks(blocks);

  // Build spacing between glyphs.
  const spacing = opts.letterSpacing > 0 ? " ".repeat(opts.letterSpacing) : "";

  // Compose rows horizontally.
  const height = aligned[0]?.length ?? 0;
  const rows: string[] = [];

  for (let row = 0; row < height; row++) {
    rows.push(aligned.map((b) => b[row]).join(spacing));
  }

  // Apply ANSI color if requested.
  const rgb    = THEMES[opts.theme] ?? null;
  const prefix = opts.bold
    ? boldSeq(opts.color) + fg(rgb, opts.color)
    : fg(rgb, opts.color);
  const suffix = reset(opts.color);

  return rows.map((r) => `${prefix}${r}${suffix}`).join("\n");
}
