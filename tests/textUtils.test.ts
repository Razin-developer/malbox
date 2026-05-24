import { describe, it, expect } from "vitest";
import {
  isMalayalamChar,
  countMalayalam,
  normalize,
  stripAnsi,
} from "../src/renderer/textUtils.js";

describe("textUtils", () => {
  it("detects Malayalam codepoints", () => {
    expect(isMalayalamChar("മ")).toBe(true);
    expect(isMalayalamChar("a")).toBe(false);
  });

  it("counts Malayalam characters", () => {
    expect(countMalayalam("Hello മല")).toBe(2);
  });

  it("normalize is idempotent (NFC)", () => {
    const s = "മലയാളം";
    expect(normalize(s)).toBe(normalize(normalize(s)));
  });

  it("stripAnsi removes color escapes", () => {
    expect(stripAnsi("\x1b[31mhi\x1b[0m")).toBe("hi");
  });
});
