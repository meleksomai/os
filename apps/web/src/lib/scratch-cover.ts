import {
  type Bristle,
  generateBristle,
  generateBrush,
  isCrossed,
  type Point,
} from "@/lib/scratch";

interface ScratchCoverOptions {
  canvas: HTMLCanvasElement;
  /** The text drawn on the cover, laid out where it should be drawn. */
  cover: HTMLElement;
  /** The text to hide under it. */
  hidden: HTMLElement;
  /** The first letter of each has a scratch through it from the start. */
  hints: HTMLElement[];
  /** Called where some of the cover has just come off. */
  onScratch: (at: Point) => void;
  /** Called once, when next to nothing of the cover is left. */
  onBare: () => void;
}

export interface ScratchCover {
  /** Scratches from the last point to this one. */
  scratchTo: (clientX: number, clientY: number) => void;
  /** Takes the brush off: the next point starts a new stroke. */
  lift: () => void;
  destroy: () => void;
}

interface Glyph {
  character: string;
  box: DOMRect;
  parent: HTMLElement;
}

/** The share of the text that must be bare before the last flecks are cleared. */
const BARE_AT = 0.92;

/** In ems: how far a stroke goes before one of its loose of its bristles is swapped. */
const BRISTLE_LIFE = 0.4;

/** In ems: letters reach a little past their boxes. */
const OVERHANG = 0.12;

/** Where each letter is checked for being bare, as shares of its box. */
const SAMPLES_X = [0.2, 0.5, 0.8];
const SAMPLES_Y = [0.3, 0.45, 0.6, 0.75];

/** The scratches through a hint, as shares of its box: x1, y1, x2, y2, width. */
const HINT_SCRATCHES = [
  [-0.05, 0.86, 0.75, 0.2, 0.13],
  [0.2, 0.88, 0.95, 0.3, 0.07],
  [0.5, 0.86, 1, 0.48, 0.04],
] as const;

function glyphsOf(element: HTMLElement): Glyph[] {
  const glyphs: Glyph[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    for (const [index, character] of [...(node.textContent ?? "")].entries()) {
      if (parent && character.trim()) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        glyphs.push({ character, box: range.getBoundingClientRect(), parent });
      }
    }
  }
  return glyphs;
}

function firstLetterOf(element: HTMLElement): DOMRect {
  return glyphsOf(element)[0]?.box ?? element.getBoundingClientRect();
}

function drawLine(
  context: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  width: number
) {
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
}

/**
 * A scratch card: a canvas over some text, painted like the page with other
 * text on it, that comes off in streaks where the pointer goes.
 *
 * Returns null where there is no canvas to draw on.
 */
export function createScratchCover({
  canvas,
  cover,
  hidden,
  hints,
  onScratch,
  onBare,
}: ScratchCoverOptions): ScratchCover | null {
  const paint = canvas.getContext("2d");
  // Everything scratched so far, kept apart so the cover can be repainted.
  const scratches = document.createElement("canvas");
  const scratch = scratches.getContext("2d");
  if (!(paint && scratch)) {
    return null;
  }

  let em = 0;
  let brush: Bristle[] = [];
  let covered: Point[] = [];
  let sampleCount = 0;
  let last: Point | null = null;
  let heading: Point = { x: 0, y: 0 };
  let travelled = 0;
  let frame = 0;

  const render = () => {
    frame = 0;
    const origin = canvas.getBoundingClientRect();
    const style = getComputedStyle(cover);
    paint.clearRect(0, 0, origin.width, origin.height);

    paint.beginPath();
    for (const box of [...hidden.getClientRects(), ...cover.getClientRects()]) {
      paint.rect(
        box.left - origin.left - OVERHANG * em,
        box.top - origin.top,
        box.width + 2 * OVERHANG * em,
        box.height
      );
    }
    paint.fillStyle = getComputedStyle(document.body).backgroundColor;
    paint.fill();

    paint.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ascent = paint.measureText("x").fontBoundingBoxAscent;
    for (const { character, box, parent } of glyphsOf(cover)) {
      paint.fillStyle = getComputedStyle(parent).color;
      paint.fillText(
        character,
        box.left - origin.left,
        box.top - origin.top + ascent
      );
    }

    paint.globalCompositeOperation = "destination-out";
    paint.drawImage(scratches, 0, 0, origin.width, origin.height);
    for (const hint of hints) {
      const { left, top, width, height } = firstLetterOf(hint);
      const at = (x: number, y: number) => ({
        x: left - origin.left + x * width,
        y: top - origin.top + y * height,
      });
      for (const [x1, y1, x2, y2, thickness] of HINT_SCRATCHES) {
        drawLine(paint, at(x1, y1), at(x2, y2), thickness * em);
      }
    }
    paint.globalCompositeOperation = "source-over";
  };

  const requestRender = () => {
    frame ||= requestAnimationFrame(render);
  };

  /** Measures everything again, under a fresh cover. */
  const layOut = () => {
    const { width, height, left, top } = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    for (const context of [paint, scratch]) {
      context.canvas.width = Math.round(width * scale);
      context.canvas.height = Math.round(height * scale);
      context.scale(scale, scale);
      context.lineCap = "round";
    }
    em = Number.parseFloat(getComputedStyle(cover).fontSize);
    brush = generateBrush(em);
    covered = [...glyphsOf(cover), ...glyphsOf(hidden)].flatMap(({ box }) =>
      SAMPLES_X.flatMap((x) =>
        SAMPLES_Y.map((y) => ({
          x: box.left - left + x * box.width,
          y: box.top - top + y * box.height,
        }))
      )
    );
    sampleCount = covered.length;
    render();
  };

  /** Wears the brush as it goes, so that no two strokes streak alike. */
  const wearBrush = (from: Point, to: Point) => {
    const next = { x: to.x - from.x, y: to.y - from.y };
    const hasTurnedBack = next.x * heading.x + next.y * heading.y < 0;
    if (hasTurnedBack) {
      brush = generateBrush(em);
    }
    heading = next;
    travelled += Math.hypot(next.x, next.y);
    if (travelled > BRISTLE_LIFE * em) {
      travelled = 0;
      brush = [...brush.slice(0, 1), ...brush.slice(2), generateBristle(em)];
    }
  };

  const scratchTo = (clientX: number, clientY: number) => {
    const origin = canvas.getBoundingClientRect();
    const to = { x: clientX - origin.left, y: clientY - origin.top };
    const from = last ?? to;
    last = to;
    wearBrush(from, to);

    const coveredBefore = covered.length;
    for (const bristle of brush) {
      const start = { x: from.x + bristle.x, y: from.y + bristle.y };
      const end = { x: to.x + bristle.x, y: to.y + bristle.y };
      drawLine(scratch, start, end, bristle.width);
      covered = covered.filter(
        (point) => !isCrossed(point, start, end, bristle.width)
      );
    }
    if (covered.length < coveredBefore) {
      onScratch({ x: clientX, y: clientY });
    }
    requestRender();

    if (sampleCount > 0 && covered.length <= sampleCount * (1 - BARE_AT)) {
      sampleCount = 0;
      onBare();
    }
  };

  const lift = () => {
    last = null;
    heading = { x: 0, y: 0 };
    brush = generateBrush(em);
  };

  layOut();
  // The first call only reports the size that was just measured.
  let isFirstReport = true;
  const resizes = new ResizeObserver(() => {
    if (!isFirstReport) {
      layOut();
    }
    isFirstReport = false;
  });
  resizes.observe(canvas);
  const themes = new MutationObserver(requestRender);
  themes.observe(document.documentElement, { attributeFilter: ["class"] });
  let isDestroyed = false;
  if (document.fonts.status !== "loaded") {
    document.fonts.ready.then(() => {
      if (!isDestroyed) {
        layOut();
      }
    });
  }

  return {
    scratchTo,
    lift,
    destroy: () => {
      isDestroyed = true;
      cancelAnimationFrame(frame);
      resizes.disconnect();
      themes.disconnect();
    },
  };
}
