import type { ThemeName } from "../types.js";

export type RGB = [number, number, number];

export const THEMES: Record<ThemeName, RGB | null> = {
  dark:  [244, 244, 245],
  green: [134, 239, 172],
  amber: [251, 191, 36],
  blue:  [147, 197, 253],
  white: [255, 255, 255],
  cyber: [232, 121, 249],
  none:  null,
};

const ESC = "\x1b[";

export function fg(rgb: RGB | null, color: boolean): string {
  if (!color || !rgb) return "";
  return `${ESC}38;2;${rgb[0]};${rgb[1]};${rgb[2]}m`;
}
export function reset(color: boolean): string {
  return color ? `${ESC}0m` : "";
}
export function bold(color: boolean): string {
  return color ? `${ESC}1m` : "";
}
