export interface Point {
  x: number;
  y: number;
}

/** One hair of the brush: where it sits from the pointer, and how thick it is. */
export interface Bristle extends Point {
  width: number;
}

/** In ems, so that the brush suits the text on every screen. */
const BRUSH_RADIUS = 0.55;
const CORE_WIDTH = 0.5;
const BRISTLE_COUNT = 14;
const THINNEST = 0.03;
const THICKEST = 0.12;

/** A loose bristle somewhere in a round brush, for text of `em` pixels. */
export function generateBristle(
  em: number,
  random: () => number = Math.random
): Bristle {
  const angle = random() * Math.PI * 2;
  const reach = Math.sqrt(random()) * BRUSH_RADIUS * em;
  return {
    x: Math.cos(angle) * reach,
    y: Math.sin(angle) * reach,
    width: (THINNEST + random() * (THICKEST - THINNEST)) * em,
  };
}

/**
 * A solid core, first, that clears a path to read through, and loose bristles
 * around it that leave its edges ragged.
 */
export function generateBrush(
  em: number,
  random: () => number = Math.random
): Bristle[] {
  return [
    { x: 0, y: 0, width: CORE_WIDTH * em },
    ...Array.from({ length: BRISTLE_COUNT }, () => generateBristle(em, random)),
  ];
}

/** Whether a line `width` thick from `from` to `to` passes over `point`. */
export function isCrossed(
  point: Point,
  from: Point,
  to: Point,
  width: number
): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared === 0
      ? 0
      : ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared;
  const t = Math.min(1, Math.max(0, along));
  return (
    Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy) <=
    width / 2
  );
}
