import { describe, it, expect } from "vitest";
import { generateGlyph } from "../src/glyphs/generator.js";
import { getCustomGlyph, getCustomStrip } from "../src/glyphs/table.js";
import { segment } from "../src/renderer/parser.js";

function genOne(text: string): string[] {
  const c = segment(text);
  expect(c).toHaveLength(1);
  return generateGlyph(c[0]);
}

const ROUNDED_ONLY = new Set(["╭", "╮", "╰", "╯", "─", "│", " "]);

// Clusters with no custom glyph → purely procedural output.
const PROCEDURAL_SAMPLES = [
  "ക", "ഖ", "ഗ", "ഘ", "ങ", "ച", "ഛ", "ഞ",
  "ണ", "ത", "ദ", "ധ", "ന", "പ", "ഫ", "ബ", "ഭ",
  "ര", "വ", "ശ", "ഷ", "സ", "ഹ",
  "കി", "കീ", "കു", "കൂ", "കേ", "കൈ",
  "ക്ഷ", "ന്ത", "ശ്ര", "സ്റ്റ",
  "കഃ", "കൊ", "കോ", "കൌ",
];

describe("procedural glyph generator", () => {
  it("only uses rounded chars — no T/cross/nubs", () => {
    for (const txt of PROCEDURAL_SAMPLES) {
      const clusters = segment(txt);
      if (clusters.some((c) => getCustomGlyph(c.base) !== null)) continue;
      const out = genOne(txt).join("");
      for (const ch of out) {
        expect(
          ROUNDED_ONLY.has(ch),
          `"${txt}" produced disallowed char "${ch}" (U+${ch.codePointAt(0)!.toString(16).toUpperCase()})`,
        ).toBe(true);
      }
    }
  });

  it("is deterministic", () => {
    expect(genOne("ഭ")).toEqual(genOne("ഭ"));
    expect(genOne("ക്ഷ")).toEqual(genOne("ക്ഷ"));
  });

  it("conjuncts widen the body", () => {
    expect(Array.from(genOne("ക്ഷ")[0]).length).toBeGreaterThanOrEqual(
      Array.from(genOne("ക")[0]).length,
    );
  });

  it("top mark adds a row above", () => {
    expect(genOne("കി").length).toBeGreaterThan(genOne("ക").length);
  });

  it("bottom mark adds a row below", () => {
    expect(genOne("കു").length).toBeGreaterThan(genOne("ക").length);
  });

  it("every row is the same width", () => {
    for (const txt of ["ക", "ഭ", "സ", "കി", "കു", "കേ", "കൊ", "ക്ഷ"]) {
      const clusters = segment(txt);
      if (clusters.some((c) => getCustomGlyph(c.base) !== null)) continue;
      const widths = genOne(txt).map((r) => Array.from(r).length);
      expect(new Set(widths).size, `unequal widths for "${txt}": ${widths}`).toBe(1);
    }
  });
});

describe("custom glyph bodies", () => {
  it("'മ' uses custom body (contains ┤)", () => {
    expect(genOne("മ").join("")).toContain("┤");
  });

  it("'ല' uses custom body (contains ├)", () => {
    expect(genOne("ല").join("")).toContain("├");
  });

  it("'യ' custom body is 7 chars wide, 5 rows", () => {
    const g = genOne("യ");
    expect(g.length).toBe(5);
    expect(Array.from(g[0]).length).toBe(7);
  });

  it("'ള' custom body is 7 chars wide, 6 rows", () => {
    const g = genOne("ള");
    expect(g.length).toBe(6);
    expect(Array.from(g[0]).length).toBe(7);
  });

  it("every row of each custom body is the same width", () => {
    for (const ch of ["മ", "ല", "യ", "ള"]) {
      const g = genOne(ch);
      const widths = g.map((r) => Array.from(r).length);
      expect(new Set(widths).size, `unequal widths for "${ch}": ${widths}`).toBe(1);
    }
  });
});

describe("reusable custom strips", () => {
  it("'ം' strip exists in table", () => {
    expect(getCustomStrip("ം")).not.toBeNull();
  });

  it("'ാ' strip exists in table", () => {
    expect(getCustomStrip("ാ")).not.toBeNull();
  });

  it("'ളം' is wider than bare 'ള'", () => {
    const bare = genOne("ള");
    const withAnusvara = genOne("ളം");
    expect(Array.from(withAnusvara[0]).length).toBeGreaterThan(
      Array.from(bare[0]).length,
    );
  });

  it("'യാ' is wider than bare 'യ'", () => {
    const bare = genOne("യ");
    const withAA = genOne("യാ");
    expect(Array.from(withAA[0]).length).toBeGreaterThan(
      Array.from(bare[0]).length,
    );
  });

  it("'കം' is wider than bare 'ക' (strip reuses across bodies)", () => {
    const bare = genOne("ക");
    const withAnusvara = genOne("കം");
    expect(Array.from(withAnusvara[0]).length).toBeGreaterThan(
      Array.from(bare[0]).length,
    );
  });

  it("'കാ' is wider than bare 'ക' (ാ strip reuses across bodies)", () => {
    const bare = genOne("ക");
    const withAA = genOne("കാ");
    expect(Array.from(withAA[0]).length).toBeGreaterThan(
      Array.from(bare[0]).length,
    );
  });

  it("every row of a body+strip glyph is the same width", () => {
    for (const txt of ["ളം", "യാ", "കം", "കാ", "ലം", "ലാ"]) {
      const g = genOne(txt);
      const widths = g.map((r) => Array.from(r).length);
      expect(new Set(widths).size, `unequal widths for "${txt}": ${widths}`).toBe(1);
    }
  });
});
