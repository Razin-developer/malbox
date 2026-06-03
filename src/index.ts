export { renderMalbox } from "./renderer/render.js";
export { segment, type Cluster } from "./renderer/parser.js";
export { generateGlyph, alignBlocks } from "./glyphs/generator.js";
export { CUSTOM_GLYPHS, getCustomGlyph } from "./glyphs/table.js";
export { THEMES, fg, reset, bold } from "./renderer/themes.js";
export { normalize, isMalayalamChar, stripAnsi } from "./renderer/textUtils.js";
export type { ThemeName, RenderOptions } from "./types.js";
export { DEFAULTS } from "./types.js";
