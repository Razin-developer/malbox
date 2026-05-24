export { renderTerminal } from "./renderer/renderTerminal.js";
export { rasterizeText, type Raster } from "./renderer/rasterize.js";
export { toHalfBlocks } from "./renderer/halfblock.js";
export { THEMES, getTheme } from "./renderer/themes.js";
export {
  normalize,
  isMalayalamChar,
  countMalayalam,
  stripAnsi,
} from "./renderer/textUtils.js";
export type { ThemeName, RenderOptions } from "./types.js";
export { DEFAULTS } from "./types.js";
