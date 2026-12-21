import type { Point } from "@/lib/scratch";

export interface Fleck extends Point {
  /** Pixels a second. */
  speedX: number;
  speedY: number;
  size: number;
  /** Radians, and radians a second. */
  angle: number;
  spin: number;
  /** Seconds it has been around, and seconds it stays. */
  age: number;
  life: number;
  color: string;
}

export interface Flecks {
  /** A crumb that drops from where the cover is scratched. */
  drop: (from: Point, color: string) => void;
  /** Confetti thrown up from all along these boxes. */
  burst: (boxes: Iterable<DOMRect>, colors: string[]) => void;
  destroy: () => void;
}

const GRAVITY = 900;
/** The share of its sideways speed a fleck keeps after a second. */
const DRAG = 0.25;
/** Pixels of text for each piece of confetti. */
const CONFETTI_SPACING = 8;
/** A frame after a pause, such as a hidden tab, moves no further than this. */
const LONGEST_STEP = 0.05;

const between = (low: number, high: number) =>
  low + Math.random() * (high - low);

/** The fleck `seconds` later. */
export function moveFleck(fleck: Fleck, seconds: number): Fleck {
  const speedY = fleck.speedY + GRAVITY * seconds;
  return {
    ...fleck,
    x: fleck.x + fleck.speedX * seconds,
    y: fleck.y + speedY * seconds,
    speedX: fleck.speedX * DRAG ** seconds,
    speedY,
    angle: fleck.angle + fleck.spin * seconds,
    age: fleck.age + seconds,
  };
}

/** Flecks over the whole page, on a canvas that is there only while they fly. */
export function createFlecks(): Flecks {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  let flecks: Fleck[] = [];
  let frame = 0;
  let before = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    flecks = [];
    canvas.remove();
  };

  const tick = (now: number) => {
    const seconds = Math.min(LONGEST_STEP, (now - before) / 1000);
    before = now;
    flecks = flecks
      .map((fleck) => moveFleck(fleck, seconds))
      .filter(({ age, life, y }) => age < life && y < window.innerHeight + 20);
    if (!context || flecks.length === 0) {
      stop();
      return;
    }

    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const { x, y, angle, size, age, life, color } of flecks) {
      context.save();
      context.globalAlpha = Math.min(1, (1 - age / life) * 2);
      context.fillStyle = color;
      context.translate(x, y);
      context.rotate(angle);
      // Seen edge-on and face-on in turn, as paper is when it tumbles.
      context.scale(1, Math.cos(angle * 2));
      context.fillRect(-size / 2, -size / 4, size, size / 2);
      context.restore();
    }
    frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frame || !context) {
      return;
    }
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * scale);
    canvas.height = Math.round(window.innerHeight * scale);
    context.scale(scale, scale);
    canvas.className = "flecks";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  return {
    drop: ({ x, y }, color) => {
      flecks.push({
        x: x + between(-8, 8),
        y: y + between(-6, 6),
        speedX: between(-60, 60),
        speedY: between(-120, 0),
        size: between(3, 6),
        angle: between(0, Math.PI),
        spin: between(-8, 8),
        age: 0,
        life: between(0.4, 0.8),
        color,
      });
      start();
    },
    burst: (boxes, colors) => {
      for (const box of boxes) {
        for (let x = box.left; x < box.right; x += CONFETTI_SPACING) {
          flecks.push({
            x,
            y: between(box.top, box.bottom),
            speedX: between(-260, 260),
            speedY: between(-680, -220),
            size: between(6, 12),
            angle: between(0, Math.PI),
            spin: between(-9, 9),
            age: 0,
            life: between(1.4, 2.4),
            color: colors[Math.floor(Math.random() * colors.length)] ?? "",
          });
        }
      }
      start();
    },
    destroy: stop,
  };
}
