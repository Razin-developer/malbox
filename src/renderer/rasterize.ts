import sharp from "sharp";
import { escapeSvg, normalize } from "./textUtils.js";
import { getTheme, rgbToCss } from "./themes.js";
import type { RenderOptions } from "../types.js";

const DEFAULT_FONT_STACK =
  "'Noto Sans Malayalam', 'Manjari', 'Nirmala UI', 'Arial Unicode MS', sans-serif";

export interface Raster {
  width: number;
  height: number;
  rgba: Buffer; // length = width * height * 4
}

/**
 * Build an SVG with the Malayalam text on a transparent background, in a
 * Malayalam-capable font, then rasterize via sharp (librsvg uses Pango/
 * HarfBuzz for proper Indic shaping). The result is trimmed to the visible
 * ink and returned as raw RGBA. If `maxCols` is given and the natural width
 * exceeds it, the image is scaled down to fit; otherwise the natural pixel
 * size is preserved so `--font-size` directly controls readability.
 */
export async function rasterizeText(
  input: string,
  options: RenderOptions,
  maxCols: number | undefined,
): Promise<Raster> {
  const fg = getTheme(options.theme);
  const text = normalize(input);
  const fontFamily = options.fontFamily ?? DEFAULT_FONT_STACK;
  const fontSize = options.fontSize;
  const padding = options.padding;
  const lineHeight = Math.round(fontSize * 1.4);

  const lines = text.split(/\r?\n/);
  const tspans = lines
    .map((ln, i) =>
      `<tspan x="${padding}" dy="${i === 0 ? 0 : lineHeight}">${escapeSvg(ln || " ")}</tspan>`,
    )
    .join("");

  // Generous canvas — we trim by alpha afterwards.
  const canvasW = 6000;
  const canvasH = padding * 2 + lineHeight * lines.length + fontSize;
  const baselineY = padding + Math.round(fontSize * 0.85);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${canvasW}" height="${canvasH}" viewBox="0 0 ${canvasW} ${canvasH}">
  <text x="${padding}" y="${baselineY}" font-family="${fontFamily}" font-size="${fontSize}" fill="${rgbToCss(fg)}" xml:space="preserve">${tspans}</text>
</svg>`;

  // Trim transparent edges using alpha (default sharp behavior on RGBA).
  const trimmed = await sharp(Buffer.from(svg, "utf8"), { density: 144 })
    .trim({ threshold: 1 })
    .png()
    .toBuffer({ resolveWithObject: true });

  let targetW = trimmed.info.width;
  let targetH = trimmed.info.height;

  // Optional soft cap on width to avoid horizontal scrollbars.
  if (maxCols && targetW > maxCols) {
    const scale = maxCols / targetW;
    targetW = maxCols;
    targetH = Math.max(2, Math.round(targetH * scale));
  }

  // Half-blocks need an even pixel height (each terminal row = 2 px rows).
  if (targetH % 2 === 1) targetH += 1;

  let pipeline = sharp(trimmed.data);
  if (targetW !== trimmed.info.width || targetH !== trimmed.info.height) {
    pipeline = pipeline.resize({
      width: targetW,
      height: targetH,
      fit: "fill",
      kernel: "lanczos3",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  } else if (targetH !== trimmed.info.height) {
    // Just pad bottom by one transparent row.
    pipeline = pipeline.extend({
      bottom: targetH - trimmed.info.height,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }

  const { data, info } = await pipeline
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return { width: info.width, height: info.height, rgba: data };
}
