export type ThemeName = "dark" | "green" | "amber" | "blue" | "white" | "cyber";

export interface RenderOptions {
  theme: ThemeName;
  /** Soft cap on output width in terminal columns. Output is only resized
   *  if it would otherwise exceed this width. Omit to allow natural size. */
  cols?: number;
  /** SVG font-size in pixels — the primary readability knob. Bigger = more
   *  pixels = bigger, sharper terminal output. */
  fontSize: number;
  /** Inner padding in pixels around the text on the source canvas. */
  padding: number;
  /** Font family override (CSS list). */
  fontFamily?: string;
}

export const DEFAULTS: RenderOptions = {
  theme: "dark",
  cols: undefined,
  fontSize: 96,
  padding: 12,
};
