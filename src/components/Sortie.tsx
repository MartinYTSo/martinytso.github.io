import { useRef } from "react";
import { opening } from "../content";
import { useReducedMotion, useScene } from "../hooks";
import { drawSortie, makeRoute, type Route } from "./jet";
import { clamp, fitCanvas, readColors } from "./scene";

/**
 * Beats 3 and 4: "Watchtower was something I built" holds still while a jet,
 * drawn in characters and dots, flies in from the bottom-right corner, loops round
 * the left and leaves across the top as you scroll. The speed
 * follows a logarithmic curve. The second half of the sentence pops up as the
 * jet reaches the top lane and stays while it flies out.
 */
export function sortie(progress: number) {
  return {
    flight: clamp((progress - 0.06) / 0.74),
    // Pops as the jet comes out of the loop onto the top lane (about 30% of the way, since the flight is front-loaded).
    second: clamp((progress - 0.27) / 0.05),
  };
}

export default function Sortie() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const second = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const fit = useRef<ReturnType<typeof fitCanvas>>(null);
  const route = useRef<Route | null>(null);
  const colors = useRef(readColors());

  useScene(
    section,
    (p) => {
      const c = fit.current;
      const r = route.current;
      if (!c || !r) return;
      const b = sortie(p);
      // Reduced motion: one still frame, mid-flight, with the whole sentence.
      drawSortie(c.ctx, r, c.width, c.height, reduced ? 0.5 : b.flight, colors.current.ink, colors.current.accent);
      const el = second.current;
      if (el && !reduced) {
        el.style.opacity = String(b.second);
        el.style.filter = b.second < 1 ? `blur(${(1 - b.second) * 6}px)` : "none";
        el.style.transform = `translateY(${(1 - b.second) * 12}px)`;
      }
    },
    {
      reduced,
      continuous: false,
      resize: () => {
        if (!canvas.current) return;
        fit.current = fitCanvas(canvas.current);
        colors.current = readColors();
        route.current = fit.current ? makeRoute(fit.current.width, fit.current.height) : null;
      },
    },
  );

  return (
    <section
      ref={section}
      id="project"
      className={`pin sortie ${reduced ? "is-static" : ""}`}
      aria-label="Watchtower, and what it supports"
    >
      <div className="pin-sticky">
        <canvas ref={canvas} className="pin-canvas" aria-hidden="true" />
        <h2 className="sortie-title">
          <span className="sortie-first">{opening.sortie.first}</span>{" "}
          <span ref={second} className="sortie-second">
            {opening.sortie.second}
          </span>
        </h2>
      </div>
    </section>
  );
}
