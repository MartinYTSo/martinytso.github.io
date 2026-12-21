import { useEffect, useMemo, useRef, useState } from "react";
import { letter } from "../content";
import { useReducedMotion, useScene } from "../hooks";
import { at, buildTrack, camera, cardTilt, panelS, ride, trackLength, type Pt } from "./flight";
import { buildRibbon, drawRibbon } from "./ribbon";
import { clamp, easeOut, fitCanvas, readColors } from "./scene";

/** Places a slab on the track: upright on the wall, lying on it once it levels out. */
const frame = (p: Pt) => `translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateY(${-p.yaw}deg) rotateX(${cardTilt(p)}deg)`;

/**
 * The chapters as a rollercoaster fly-through. The ribbon is drawn on one canvas
 * with the same camera as the CSS 3D world that holds the four chapter slabs, so
 * the text stays real (sharp, selectable, readable by screen readers) while the
 * heavy geometry costs a couple of milliseconds a frame.
 */
export default function Flythrough() {
  const n = letter.chapters.length;
  const section = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLElement | null)[]>([]);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const fit = useRef<ReturnType<typeof fitCanvas>>(null);
  const width = useRef(1280);
  const colors = useRef({ ink: "#f2eee7", accent: "#ff3a26" });
  const shown = useRef({ active: -1, fade: [] as number[] });
  const reduced = useReducedMotion();
  // Reduced motion gets the chapters as plain stacked cards.
  const still = reduced;
  // The card lifted off the track to face the viewer, if any.
  const [open, setOpen] = useState<number | null>(null);
  const openRef = useRef<number | null>(null);
  const slabs = useRef<(HTMLElement | null)[]>([]);
  const look = useRef(68);
  // How far the camera has settled into the lifted card (0 riding, 1 head-on), and what it is heading for.
  const liftT = useRef(0);
  const liftGoal = useRef(0);
  const liftIdx = useRef(0);
  const liftRaf = useRef(0);
  const lastP = useRef(0);
  const render = useRef<(p: number) => void>(() => {});

  /** Eases the camera toward (or away from) the lifted card, redrawing each frame. */
  const settle = () => {
    if (liftRaf.current) return;
    let prev = performance.now();
    const tick = (now: number) => {
      liftRaf.current = 0;
      const step = Math.min(now - prev, 50) / 550;
      prev = now;
      const d = liftGoal.current - liftT.current;
      liftT.current += Math.sign(d) * Math.min(Math.abs(d), step);
      render.current(lastP.current);
      if (liftT.current !== liftGoal.current) liftRaf.current = requestAnimationFrame(tick);
    };
    liftRaf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(liftRaf.current), []);

  const close = () => {
    openRef.current = null;
    liftGoal.current = 0;
    setOpen(null);
    settle();
  };
  const toggle = (i: number) => {
    if (openRef.current === i) return close();
    // Tilt the card toward the viewer by how far the camera looks down, so it faces it head-on.
    slabs.current[i]?.style.setProperty("--lift-rot", `${look.current - cardTilt(slabAt[i])}deg`);
    openRef.current = i;
    liftIdx.current = i;
    liftGoal.current = 1;
    setOpen(i);
    settle();
  };

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const track = useMemo(() => buildTrack(trackLength(n)), [n]);
  const ribbon = useMemo(() => buildRibbon(track), [track]);
  const slabAt = useMemo(() => Array.from({ length: n }, (_, i) => at(track, panelS(i))), [track, n]);
  const floor = useMemo(() => {
    const xs = track.map((p) => p.x);
    const zs = track.map((p) => p.z);
    const ys = track.map((p) => p.y);
    return {
      cx: (Math.min(...xs) + Math.max(...xs)) / 2,
      cz: (Math.min(...zs) + Math.max(...zs)) / 2,
      y: Math.max(...ys) + 70, // the grid lies just under the floor of the track
    };
  }, [track]);

  render.current = (p) => {
      if (still) return;
      const k = clamp(width.current / 760, 0.62, 1); // a smaller world on a narrow screen
      const r = ride(p, n);
      const c = camera(track, r.s);
      look.current = c.look;
      // Scrolling away from a lifted card sets it back down.
      if (openRef.current !== null && Math.abs(r.pos - openRef.current) > 0.12) close();
      // With a card lifted the camera squares up to it: same heading, level, and rising with it.
      const t = easeOut(liftT.current);
      if (t > 0) {
        c.yaw += (slabAt[liftIdx.current].yaw - c.yaw) * t;
        c.roll *= 1 - t;
        c.y -= 120 * t;
      }

      if (world.current) {
        world.current.style.transform = `scale3d(${k}, ${k}, ${k}) rotateZ(${c.roll}deg) rotateX(${-c.look}deg) rotateY(${c.yaw}deg) translate3d(${-c.x}px, ${-c.y}px, ${-c.z}px)`;
      }
      const f = fit.current;
      if (f) drawRibbon(f.ctx, ribbon, c, k, f.width, f.height, colors.current.accent, colors.current.ink, floor);

      // Slabs dim with distance, so the next chapter appears out of the haze.
      slabAt.forEach((s, i) => {
        const dist = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z);
        const o = Math.round(clamp(1.2 - (dist - 1500) / 2600) * 50) / 50;
        if (shown.current.fade[i] !== o) {
          shown.current.fade[i] = o;
          const el = panels.current[i];
          if (el) {
            el.style.opacity = String(o);
            el.style.pointerEvents = o > 0.6 ? "auto" : "none";
          }
        }
      });

      if (shown.current.active !== r.active) {
        shown.current.active = r.active;
        tabs.current.forEach((t, i) => t?.classList.toggle("is-active", i === r.active));
        if (count.current) count.current.textContent = `${String(r.active + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${clamp(p)})`;
  };

  useScene(
    section,
    (p) => {
      lastP.current = p;
      render.current(p);
    },
    {
      reduced: still,
      continuous: false,
      resize: () => {
        if (canvas.current) fit.current = fitCanvas(canvas.current);
        width.current = stage.current?.clientWidth ?? 1280;
        const col = readColors();
        colors.current = { ink: col.ink, accent: col.accent };
      },
    },
  );

  return (
    <div ref={section} id="chapters" className={`pin fly ${still ? "is-static" : ""}`}>
      <div ref={stage} className="pin-sticky fly-stage">
        <canvas ref={canvas} className="fly-canvas" aria-hidden="true" />
        <div ref={world} className="fly-world">
          {letter.chapters.map((c, i) => {
            const right = i % 2 === 0;
            return (
              <div key={c.title} className="fly-frame" style={{ transform: frame(slabAt[i]) }}>
                <article
                  ref={(el) => void (slabs.current[i] = el)}
                  className={`fly-slab ${open === i ? "is-open" : ""}`}
                >
                  <div ref={(el) => void (panels.current[i] = el)} className="fly-panel"
                    style={still ? undefined : { opacity: i === 0 ? 1 : 0 }}
                    onClick={() => {
                      // Anywhere on the card lifts it, unless the visitor was selecting text.
                      if (window.getSelection()?.toString()) return;
                      toggle(i);
                    }}
                  >
                    <button
                      type="button"
                      className="fly-lift"
                      aria-expanded={open === i}
                      aria-label={open === i ? `Lower the ${c.tab} card back onto the track` : `Lift the ${c.tab} card flat`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(i);
                      }}
                    >
                      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                        {open === i ? <path d="M3 6l5 5 5-5" /> : <path d="M5 3h8v8M13 3L4 12" />}
                      </svg>
                    </button>
                    <p className="fly-num">
                      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")} <span>{c.tab}</span>
                    </p>
                    <h2>{c.title}</h2>
                    <p className="fly-body">{c.body}</p>
                    <dl className="fly-facts">
                      {c.facts.map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="fly-dim" aria-hidden="true">
                    <span>Δx</span>
                  </div>
                  <div className={`fly-callout ${right ? "is-right" : "is-left"}`} aria-hidden="true">
                    <b>{c.tab}</b>
                    <span>{c.facts[0][1]}</span>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        <div className="fly-hud" aria-hidden="true">
          <span ref={count} className="fly-count">
            01 / {String(n).padStart(2, "0")}
          </span>
          <div className="fly-tabs">
            {letter.chapters.map((c, i) => (
              <span
                key={c.tab}
                ref={(el) => void (tabs.current[i] = el)}
                className={`fly-tab ${i === 0 ? "is-active" : ""}`}
              >
                {c.tab}
              </span>
            ))}
          </div>
          <span className="fly-bar">
            <span ref={bar} />
          </span>
        </div>
      </div>
    </div>
  );
}
