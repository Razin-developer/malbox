import type { ThemeName } from "../types.js";

export type RGB = [number, number, number];

// Themes are just a foreground color now — background is transparent and
// the terminal's own background is what you see behind the glyphs.
export const THEMES: Record<ThemeName, RGB> = {
  dark:  [244, 244, 245],
  green: [134, 239, 172],
  amber: [251, 191, 36],
  blue:  [147, 197, 253],
  white: [255, 255, 255],
  cyber: [232, 121, 249],
};

export function getTheme(name: ThemeName): RGB {
  return THEMES[name] ?? THEMES.dark;
}

export function rgbToCss(rgb: RGB): string {
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}
