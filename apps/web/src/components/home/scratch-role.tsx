import {
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createFlecks, type Flecks } from "@/lib/flecks";
import { createScratchCover, type ScratchCover } from "@/lib/scratch-cover";

/**
 * - `printed`: the cover is plain text, as the server sends it.
 * - `covered`: it is a canvas over the role, ready to be scratched.
 * - `revealed`: it is gone.
 */
type ScratchState = "printed" | "covered" | "revealed";

const ROLE_TEXT =
  "a member of the healthcare AI team at AWS, where it's always Day 1.";

/**
 * A sentence, begun by `children`, whose ending scratches off to show the
 * current role. It comes off in streaks where the pointer passes, a mouse
 * hovering or a finger rubbing. Keyboard users get a button that clears it
 * all, and screen readers get the role as plain text.
 */
export function ScratchRole({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverTextRef = useRef<HTMLSpanElement>(null);
  const roleRef = useRef<HTMLSpanElement>(null);
  // Two letters are scratched from the start, one in the sentence and one in
  // the role: odd enough to make a visitor try the rest.
  const coverHintRef = useRef<HTMLSpanElement>(null);
  const roleHintRef = useRef<HTMLSpanElement>(null);
  const cover = useRef<ScratchCover | null>(null);
  const flecks = useRef<Flecks | null>(null);
  const [state, setState] = useState<ScratchState>("printed");
  const isRevealed = state === "revealed";

  // None for those who would rather have less motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    flecks.current = createFlecks();
    return () => {
      flecks.current?.destroy();
      flecks.current = null;
    };
  }, []);

  const reveal = useCallback(() => {
    setState("revealed");
    if (roleRef.current) {
      const { color } = getComputedStyle(document.body);
      const muted = getComputedStyle(roleRef.current).color;
      flecks.current?.burst(roleRef.current.getClientRects(), [color, muted]);
    }
  }, []);

  useEffect(() => {
    if (
      isRevealed ||
      !(canvasRef.current && coverTextRef.current && roleRef.current)
    ) {
      return;
    }
    cover.current = createScratchCover({
      canvas: canvasRef.current,
      cover: coverTextRef.current,
      hidden: roleRef.current,
      hints: [coverHintRef.current, roleHintRef.current].filter(
        (hint) => hint !== null
      ),
      onScratch: (at) => {
        if (roleRef.current) {
          flecks.current?.drop(at, getComputedStyle(roleRef.current).color);
        }
      },
      onBare: reveal,
    });
    if (cover.current) {
      setState("covered");
    }
    return () => {
      cover.current?.destroy();
      cover.current = null;
    };
  }, [isRevealed, reveal]);

  const scratch = (event: PointerEvent<HTMLSpanElement>) =>
    cover.current?.scratchTo(event.clientX, event.clientY);
  const lift = () => cover.current?.lift();

  return (
    <span
      className="scratch-sentence"
      data-state={state}
      onPointerCancel={lift}
      onPointerDown={(event) => {
        lift();
        scratch(event);
      }}
      onPointerLeave={lift}
      onPointerMove={scratch}
      onPointerUp={lift}
    >
      {children} <span className="sr-only">{ROLE_TEXT}</span>
      {isRevealed ? null : (
        <button
          className="scratch-button sr-only"
          onClick={reveal}
          type="button"
        >
          Scratch off my current role
        </button>
      )}
      <span aria-hidden className="scratch-role" ref={roleRef}>
        a member of the <span className="text-foreground">healthcare AI</span>{" "}
        team at{" "}
        <span className="text-foreground" ref={roleHintRef}>
          AWS
        </span>
        , where it's always <span className="text-foreground">Day 1</span>.
      </span>
      {/* Begins the sentence again, unseen, so that its ending wraps in place */}
      <span aria-hidden className="scratch-cover">
        <span className="invisible">{children} </span>
        <span ref={coverTextRef}>
          working in the <span className="text-foreground">healthcare AI</span>{" "}
          s<span ref={coverHintRef}>pace</span>.
        </span>
      </span>
      <canvas aria-hidden className="scratch-canvas" ref={canvasRef} />
    </span>
  );
}
