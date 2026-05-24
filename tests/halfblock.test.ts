import { describe, it, expect } from "vitest";
import { toHalfBlocks } from "../src/renderer/halfblock.js";
import { stripAnsi } from "../src/renderer/textUtils.js";

function buf(w: number, h: number, fill: (x: number, y: number) => [number, number, number, number]): Buffer {
  const b = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const p = fill(x, y);
      b[i] = p[0]; b[i + 1] = p[1]; b[i + 2] = p[2]; b[i + 3] = p[3];
    }
  }
  return b;
}

describe("toHalfBlocks (alpha-aware, no bg)", () => {
  it("transparent → spaces, no bg color escape", () => {
    const rgba = buf(3, 2, () => [0, 0, 0, 0]);
    const out = toHalfBlocks({ width: 3, height: 2, rgba });
    expect(stripAnsi(out)).toBe("   ");
    expect(out).not.toContain("\x1b[48;");
  });

  it("solid ink → full blocks with fg only, no bg", () => {
    const rgba = buf(2, 2, () => [200, 100, 50, 255]);
    const out = toHalfBlocks({ width: 2, height: 2, rgba });
    expect(stripAnsi(out)).toBe("██");
    expect(out).toContain("\x1b[38;2;200;100;50m");
    expect(out).not.toContain("\x1b[48;");
  });

  it("top ink only → ▀ , bottom ink only → ▄", () => {
    // 2-wide image: col 0 has top pixel ink only, col 1 has bottom pixel ink only
    const rgba = buf(2, 2, (x, y) =>
      (x === 0 && y === 0) || (x === 1 && y === 1)
        ? [10, 20, 30, 255]
        : [0, 0, 0, 0],
    );
    const out = stripAnsi(toHalfBlocks({ width: 2, height: 2, rgba }));
    expect(out).toBe("▀▄");
  });

  it("two different ink colors top+bot → ▀ with fg+bg", () => {
    const rgba = buf(1, 2, (_, y) =>
      y === 0 ? [255, 0, 0, 255] : [0, 0, 255, 255],
    );
    const out = toHalfBlocks({ width: 1, height: 2, rgba });
    expect(stripAnsi(out)).toBe("▀");
    expect(out).toContain("\x1b[38;2;255;0;0m");
    expect(out).toContain("\x1b[48;2;0;0;255m");
  });
});
