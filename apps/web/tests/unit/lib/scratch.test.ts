import { describe, expect, it } from "vitest";
import { generateBrush, isCrossed } from "@/lib/scratch";

describe("generateBrush", () => {
  it("keeps every bristle within about half a line of the pointer", () => {
    for (const { x, y } of generateBrush(30)) {
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(30 * 0.55);
    }
  });

  it("grows with the text", () => {
    const small = generateBrush(10, () => 0.5);
    const large = generateBrush(30, () => 0.5);
    for (const [index, { width }] of small.entries()) {
      expect(large[index]?.width).toBeCloseTo(width * 3);
    }
  });
});

describe("isCrossed", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 100, y: 0 };

  it("is true under the line, up to half its width", () => {
    expect(isCrossed({ x: 50, y: 2 }, from, to, 4)).toBe(true);
    expect(isCrossed({ x: 50, y: 3 }, from, to, 4)).toBe(false);
  });

  it("stops at the ends of the line", () => {
    expect(isCrossed({ x: 110, y: 0 }, from, to, 4)).toBe(false);
  });

  it("treats a tap as a dot", () => {
    expect(isCrossed({ x: 1, y: 0 }, from, from, 4)).toBe(true);
    expect(isCrossed({ x: 5, y: 0 }, from, from, 4)).toBe(false);
  });
});
