export type ThemeName =
  | "dark" | "green" | "amber" | "blue" | "white" | "cyber" | "none";

export interface RenderOptions {
  theme: ThemeName;
  bold: boolean;
  color: boolean;
  /** Spaces inserted between adjacent cluster glyphs. */
  letterSpacing: number;
}

export const DEFAULTS: RenderOptions = {
  theme: "dark",
  bold: false,
  color: true,
  letterSpacing: 1,
};
