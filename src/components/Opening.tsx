import { useEffect, useMemo, useRef } from "react";
import { opening } from "../content";
import { useReducedMotion, useScene } from "../hooks";
import { buildTiles, drawTiles, stepTiles, type Pointer } from "./liquid";
import { buildNetwork, drawNetwork } from "./network";
import { clamp, easeOut, fitCanvas, readColors, steps } from "./scene";

/**
 * One beat per quote. Each fades in as the previous one leaves, and the first
 * is already there on load. The network behind them pulls back as you scroll.
 */
export function beats(progress: number, count = opening.quotes.length) {
  const quotes = steps(progress, count);
  return { quotes, pull: clamp(progress / 0.9) };
}

function show(el: HTMLElement | null, v: number, from: number) {
  if (!el) return;
  el.style.opacity = String(v);
  el.style.transform = `scale(${from + (1 - from) * v})`;
  el.style.filter = v < 1 ? `blur(${(1 - v) * 6}px)` : "none";
  el.style.visibility = v <= 0.01 ? "hidden" : "visible";
}

export default function Opening() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const figures = useRef<(HTMLElement | null)[]>([]);
  const hint = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const net = useMemo(() => buildNetwork(), []);
  const fit = useRef<ReturnType<typeof fitCanvas>>(null);
  const liquid = useRef<HTMLCanvasElement>(null);
  const liquidFit = useRef<ReturnType<typeof fitCanvas>>(null);
  const tiles = useMemo(() => buildTiles(window.innerWidth < 700 ? 80 : 150), []);
  const ptr = useRef<Pointer>({ x: 0, y: 0, vx: 0, vy: 0, active: false });
  const lastMove = useRef({ t: -99, at: 0 });
  const lastFrame = useRef(0);
  const colors = useRef(readColors());

  // The pointer only feeds the liquid layer. Nothing here reads or writes scroll progress.
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      const cv = liquid.current;
      if (!cv) return;
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const now = performance.now() / 1000;
      const dt = Math.max(now - lastMove.current.at, 0.008);
      const p = ptr.current;
      if (lastMove.current.t > 0) {
        p.vx += ((x - p.x) / dt - p.vx) * 0.4;
        p.vy += ((y - p.y) / dt - p.vy) * 0.4;
      }
      p.x = x;
      p.y = y;
      p.active = true;
      lastMove.current = { t: now, at: now };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  useScene(
    section,
    (p, time) => {
      const c = fit.current;
      if (!c) return;
      const b = beats(p);
      drawNetwork(c.ctx, net, {
        width: c.width,
        height: c.height,
        pull: easeOut(b.pull),
        arrive: 0,
        time,
        colors: colors.current,
        still: reduced,
      });
      if (reduced) return;
      const l = liquidFit.current;
      if (l) {
        const dt = lastFrame.current ? time - lastFrame.current : 0.016;
        lastFrame.current = time;
        const p = ptr.current;
        // With no pointer (touch, or idle for a while) a slow virtual one keeps the liquid alive.
        if (time - lastMove.current.at > 2.5) {
          const nx = l.width * (0.5 + 0.22 * Math.cos(time * 0.5));
          const ny = l.height * (0.5 + 0.18 * Math.sin(time * 0.7));
          p.vx = (nx - p.x) / Math.max(dt, 0.008);
          p.vy = (ny - p.y) / Math.max(dt, 0.008);
          p.x = nx;
          p.y = ny;
          p.active = true;
        } else {
          p.vx *= 0.9;
          p.vy *= 0.9;
        }
        stepTiles(tiles, p, dt, l.width, l.height, time);
        drawTiles(l.ctx, tiles, p, l.width, l.height, time, colors.current.ink, colors.current.accent);
      }
      // A quote leaves by shrinking away and the next arrives from slightly larger.
      b.quotes.forEach((v, i) => show(figures.current[i], v, i === 0 ? 0.94 : 1.06));
      if (hint.current) hint.current.style.opacity = String(clamp(1 - b.pull * 6));
    },
    {
      reduced,
      continuous: true,
      resize: () => {
        if (canvas.current) fit.current = fitCanvas(canvas.current);
        if (liquid.current) liquidFit.current = fitCanvas(liquid.current);
        colors.current = readColors();
      },
    },
  );

  return (
    <section
      ref={section}
      id="why"
      className={`pin opening ${reduced ? "is-static" : ""}`}
      aria-label="What a user said about Watchtower"
    >
      <div className="pin-sticky">
        <canvas ref={canvas} className="pin-canvas opening-net" aria-hidden="true" />
        {reduced ? null : <canvas ref={liquid} className="pin-canvas opening-liquid" aria-hidden="true" />}
        <div className="opening-layer">
          {opening.quotes.map((lines, i) => (
            <figure
              key={i}
              ref={(el) => void (figures.current[i] = el)}
              className={`opening-figure ${i > 0 ? "is-later" : ""}`}
            >
              <svg className="opening-mark" viewBox="0 0 48 36" aria-hidden="true" focusable="false">
                <path d="M0 36V22C0 9.6 6.4 2.4 19 0l1.6 5.6C14 7.2 11.2 11 11 16h9v20H0Zm27 0V22C27 9.6 33.4 2.4 46 0l1.6 5.6C41 7.2 38.200 11 38 16h9v20H27Z" />
              </svg>
              <blockquote className="opening-quote">
                {lines.map((line, j) => (
                  <span key={j} className="opening-line">
                    {j > 0 && " "}
                    {line}
                  </span>
                ))}
              </blockquote>
              <figcaption className="opening-cite">{opening.speaker}</figcaption>
            </figure>
          ))}
        </div>
        <p ref={hint} className="opening-hint" aria-hidden="true">
          Scroll
        </p>
      </div>
    </section>
  );
}
