import { rasterizeText } from "./rasterize.js";
import { toHalfBlocks } from "./halfblock.js";
import type { RenderOptions } from "../types.js";
import { DEFAULTS } from "../types.js";

/**
 * Render Malayalam → ANSI half-block string ready to write to the terminal.
 * No background — the terminal's own background shows through.
 *
 * Output size is driven by --font-size. --cols is only a soft cap that
 * resizes down if the natural width would exceed it (default: terminal
 * width). Pass cols: 0 to disable the cap entirely.
 */
export async function renderTerminal(
  input: string,
  options: Partial<RenderOptions> = {},
): Promise<string> {
  const opts: RenderOptions = { ...DEFAULTS, ...options };

  let cap: number | undefined;
  if (opts.cols === undefined) {
    cap = process.stdout.columns ?? undefined;
  } else if (opts.cols > 0) {
    cap = opts.cols;
  } else {
    cap = undefined; // explicitly disabled
  }

  const raster = await rasterizeText(input, opts, cap);
  return toHalfBlocks(raster);
}
