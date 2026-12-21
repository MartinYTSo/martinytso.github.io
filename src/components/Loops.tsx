import { useEffect, useMemo, useRef } from "react";
import { opening, work } from "../content";
import { useReducedMotion, useScene } from "../hooks";
import { buildLoops, drawLoops } from "./loopsDraw";
import { scrambleTo } from "./scramble";
import { clamp, easeInOut, easeOut, fitCanvas, lerp, readColors } from "./scene";

/**
 * Beat 4 pulls back from one project to the whole set of loops and tilts them
 * away as you scroll. Beat 5 gathers the loops in and zooms the statement out.
 */
export function loopBeats(progress: number) {
  return {
    pull: clamp(progress / 0.3),
    tilt: clamp(progress / 0.42),
    contract: clamp((progress - 0.44) / 0.2),
    arrive: clamp((progress - 0.5) / 0.22),
    // The next section slides up over this one during the last stretch.
    covered: clamp((progress - 0.76) / 0.24),
  };
}

export default function Loops() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const statement = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const nodes = useMemo(() => buildLoops(work.map((w) => w.short)), []);
  const fit = useRef<ReturnType<typeof fitCanvas>>(null);
  const colors = useRef(readColors());
  const card = useRef<HTMLDivElement>(null);
  const cardYear = useRef<HTMLParagraphElement>(null);
  const cardTitle = useRef<HTMLHeadingElement>(null);
  const cardBody = useRef<HTMLParagraphElement>(null);
  const target = useRef<{ x: number; y: number } | null>(null);
  const smooth = useRef<{ x: number; y: number } | null>(null);
  const shown = useRef(-1);
  const cancels = useRef<(() => void)[]>([]);
  const lastTime = useRef(0);

  // Mouse only; touch has no hover. The pointer feeds this scene's light and nothing else.
  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      const cv = canvas.current;
      if (!cv || e.pointerType === "touch") return;
      const r = cv.getBoundingClientRect();
      target.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const leave = () => (target.current = null);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  const showCard = (hit: { node: number; x: number; y: number } | null) => {
    const el = card.current;
    const c = fit.current;
    if (!el || !c) return;
    if (!hit) {
      if (shown.current !== -1) {
        shown.current = -1;
        el.classList.remove("is-on");
      }
      return;
    }
    const w = work[hit.node];
    if (shown.current !== hit.node) {
      shown.current = hit.node;
      cancels.current.forEach((f) => f());
      if (cardYear.current) cardYear.current.textContent = w.year;
      el.classList.add("is-on");
      cancels.current = [
        cardTitle.current ? scrambleTo(cardTitle.current, w.title, 520) : () => {},
        cardBody.current ? scrambleTo(cardBody.current, w.description, 900) : () => {},
      ];
    }
    // Beside the node, flipped to the other side near the screen edge.
    const cw = el.offsetWidth || 320;
    const ch = el.offsetHeight || 180;
    const flip = hit.x + 22 + cw > c.width - 12;
    const x = clamp(flip ? hit.x - 22 - cw : hit.x + 22, 12, Math.max(12, c.width - cw - 12));
    const y = clamp(hit.y - 24, 70, Math.max(70, c.height - ch - 12));
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  useScene(
    section,
    (p, time) => {
      const c = fit.current;
      if (!c) return;
      const b = loopBeats(p);
      const dt = lastTime.current ? Math.min(time - lastTime.current, 0.05) : 0.016;
      lastTime.current = time;
      // The light follows the cursor with a little lag.
      const tg = target.current;
      if (tg && !reduced) {
        const sm = smooth.current ?? (smooth.current = { ...tg });
        const k = Math.min(1, dt * 14);
        sm.x += (tg.x - sm.x) * k;
        sm.y += (tg.y - sm.y) * k;
      } else smooth.current = null;
      const live = !reduced && b.pull > 0.85 && b.contract < 0.02;
      const hit = drawLoops(c.ctx, nodes, {
        pointer: live ? smooth.current : null,
        pick: live,
        width: c.width,
        height: c.height,
        tilt: reduced ? 1.0 : lerp(0.16, 1.1, easeInOut(b.tilt)),
        pull: reduced ? 1 : easeInOut(b.pull),
        contract: reduced ? 0 : easeInOut(b.contract),
        time,
        colors: colors.current,
        still: reduced,
      });
      showCard(hit);
      const s = statement.current;
      if (!s || reduced) return;
      // Stack: the pinned scene recedes as the next one covers it.
      if (sticky.current) {
        sticky.current.style.transform = `scale(${1 - 0.06 * b.covered})`;
        sticky.current.style.opacity = String(1 - 0.55 * b.covered);
      }
      // Starts oversized, as if the camera were inside it, and settles to its natural size.
      const a = easeOut(b.arrive);
      s.style.transform = `scale(${2.6 - 1.6 * a})`;
      s.style.opacity = String(clamp(b.arrive * 2.2));
    },
    {
      reduced,
      continuous: true,
      resize: () => {
        if (canvas.current) fit.current = fitCanvas(canvas.current);
        colors.current = readColors();
      },
    },
  );

  return (
    <section
      ref={section}
      id="loops"
      className={`pin loops ${reduced ? "is-static" : ""}`}
      aria-label="My projects as loops, and what I deliver"
    >
      <div ref={sticky} className="pin-sticky">
        <canvas ref={canvas} className="pin-canvas" aria-hidden="true" />
        <div className="loops-layer">
          <div ref={card} className="loops-card" aria-hidden="true">
            <p ref={cardYear} className="loops-card-year" />
            <h3 ref={cardTitle} className="loops-card-title" />
            <p ref={cardBody} className="loops-card-body" />
          </div>
          <div ref={statement} className="loops-statement">
            <h2>{opening.statement}</h2>
          </div>
        </div>
      </div>
    </section>
  );
}
