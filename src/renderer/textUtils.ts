const MALAYALAM_RANGE = /[ഀ-ൿ]/;

export function isMalayalamChar(ch: string): boolean {
  return MALAYALAM_RANGE.test(ch);
}

export function countMalayalam(text: string): number {
  let n = 0;
  for (const ch of text) if (isMalayalamChar(ch)) n++;
  return n;
}

export function normalize(input: string): string {
  return input.normalize("NFC");
}

/** Strip ANSI escape sequences (used for tests). */
export function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*m/g, "");
}

/** Escape characters that are XML-sensitive inside an SVG text node. */
export function escapeSvg(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
