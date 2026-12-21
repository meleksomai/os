import { describe, expect, it } from "vitest";
import { type Fleck, moveFleck } from "@/lib/flecks";

const FLECK: Fleck = {
  x: 0,
  y: 0,
  speedX: 100,
  speedY: -300,
  size: 6,
  angle: 0,
  spin: 2,
  age: 0,
  life: 2,
  color: "black",
};

describe("moveFleck", () => {
  it("goes up, slows sideways, tumbles and ages", () => {
    const moved = moveFleck(FLECK, 0.1);

    expect(moved.y).toBeLessThan(0);
    expect(moved.speedX).toBeLessThan(FLECK.speedX);
    expect(moved.angle).toBeCloseTo(0.2);
    expect(moved.age).toBeCloseTo(0.1);
  });

  it("comes back down", () => {
    let fleck = FLECK;
    for (let step = 0; step < 20; step += 1) {
      fleck = moveFleck(fleck, 0.05);
    }
    expect(fleck.y).toBeGreaterThan(0);
  });
});
