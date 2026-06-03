const MALAYALAM_RANGE = /[ഀ-ൿ]/;

export function isMalayalamChar(ch: string): boolean {
  return MALAYALAM_RANGE.test(ch);
}

export function normalize(input: string): string {
  return input.normalize("NFC");
}

/** Strip ANSI escape sequences (used for tests). */
export function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*m/g, "");
}
