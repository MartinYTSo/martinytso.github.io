import { useMemo, useRef } from "react";
import { letter } from "../content";
import { useReducedMotion, useScene } from "../hooks";
import { clamp, easeInOut } from "./scene";

/**
 * The closing line, from the Framer light-band spec: a thin horizontal strip
 * of light runs left to right, the words appear in reading order just ahead
 * of its head, and a brighter point crosses the sentence a little later. The
 * full sentence then holds. The light never distorts the text.
 */
export function bands(progress: number, words: number) {
  const t = clamp((progress - 0.08) / 0.62);
  const head = easeInOut(t) * 1.12;
  return {
    head,
    bright: head - 0.12,
    words: Array.from({ length: words }, (_, i) => clamp((head - (i + 0.5) / words) / 0.1)),
  };
}

export default function Closing() {
  const section = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const spot = useRef<HTMLSpanElement>(null);
  const wordEls = useRef<(HTMLSpanElement | null)[]>([]);
  const reduced = useReducedMotion();
  const words = useMemo(() => letter.closing.split(" "), []);

  useScene(
    section,
    (p) => {
      if (reduced) return;
      const b = bands(p, words.length);
      const w = stage.current?.offsetWidth ?? 0;
      const lit = clamp(b.head * 8) * (1 - clamp((b.head - 1) / 0.1));
      const sx = clamp(b.head);
      if (strip.current) {
        strip.current.style.transform = `scaleX(${sx})`;
        strip.current.style.opacity = String(lit);
      }
      if (glow.current) {
        glow.current.style.transform = `scaleX(${sx})`;
        glow.current.style.opacity = String(lit * 0.6);
      }
      if (spot.current) {
        spot.current.style.transform = `translate3d(${clamp(b.bright, 0, 1) * w}px, -50%, 0)`;
        spot.current.style.opacity = String(clamp(b.bright * 6) * (1 - clamp((b.bright - 0.95) / 0.1)));
      }
      b.words.forEach((v, i) => {
        const el = wordEls.current[i];
        if (!el) return;
        el.style.opacity = String(0.12 + 0.88 * v);
        el.style.filter = v < 1 ? `blur(${(1 - v) * 4}px)` : "none";
      });
    },
    { reduced, continuous: false },
  );

  return (
    <div ref={section} id="closing" className={`pin closing ${reduced ? "is-static" : ""}`}>
      <div className="pin-sticky closing-sticky">
        <div ref={stage} className="closing-stage">
          <span ref={glow} className="closing-glow" aria-hidden="true" />
          <span ref={strip} className="closing-strip" aria-hidden="true" />
          <span ref={spot} className="closing-spot" aria-hidden="true" />
          <p className="closing-text">
            {words.map((word, i) => (
              <span key={i} ref={(el) => void (wordEls.current[i] = el)} className="closing-word">
                {word}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}
