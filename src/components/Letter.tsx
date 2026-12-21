import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { letter, person } from "../content";
import { useReducedMotion, useScene, useWebGL } from "../hooks";
import Closing from "./Closing";
import { lerp, steps } from "./scene";

const Scene = lazy(() => import("./PipelineScene"));

/**
 * The cover letter as the page's main copy. A short statement holds still on
 * the left while a tilted notebook on the right moves slowly forward and
 * shows one chapter at a time, as in the Explorer and Notebooks motion spec.
 */
export default function Letter() {
  const hero = useRef<HTMLDivElement>(null);
  const chapters = useRef<HTMLDivElement>(null);
  const device = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLElement | null)[]>([]);
  const views = useRef<(HTMLElement | null)[]>([]);
  const tabs = useRef<(HTMLElement | null)[]>([]);
  const [visible, setVisible] = useState(true);
  const reducedMotion = useReducedMotion();
  const webgl = useWebGL();

  // Stop drawing the scene once the first screen has scrolled away.
  useEffect(() => {
    const el = hero.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useScene(
    chapters,
    (p) => {
      if (reducedMotion) return;
      const v = steps(p, letter.chapters.length);
      let on = 0;
      v.forEach((x, i) => {
        if (x > v[on]) on = i;
        const h = heads.current[i];
        const w = views.current[i];
        if (h) {
          h.style.opacity = String(x);
          h.style.transform = `translateY(${(1 - x) * 14}px)`;
        }
        if (w) {
          w.style.opacity = String(x);
          w.style.pointerEvents = x > 0.5 ? "auto" : "none";
        }
      });
      tabs.current.forEach((t, i) => t?.classList.toggle("is-active", i === on));
      // The notebook tilts slightly and drifts toward you; the text stays readable.
      if (device.current) {
        device.current.style.transform = `rotateY(${lerp(-16, -7, p)}deg) rotateX(${lerp(5, 2, p)}deg) scale(${lerp(0.94, 1.03, p)})`;
      }
    },
    { reduced: reducedMotion, continuous: false },
  );

  return (
    <section id="letter" className="letter" aria-label="In my own words">
      <div ref={hero} className="letter-hero">
        <div className="letter-canvas" aria-hidden="true">
          {webgl ? (
            <Suspense fallback={null}>
              <Scene active={-1} reducedMotion={reducedMotion} visible={visible} />
            </Suspense>
          ) : null}
        </div>
        <div className="letter-intro">
          <p className="hero-role">
            {person.role}, {person.org}
          </p>
          <h1>{letter.headline}</h1>
          <p className="letter-lead">{letter.lead}</p>
        </div>
      </div>

      <div
        ref={chapters}
        id="chapters"
        className={`pin chapters ${reducedMotion ? "is-static" : ""}`}
      >
        <div className="pin-sticky chapters-stage">
          <div className="chapters-heads">
            {letter.chapters.map((c, i) => (
              <div
                key={c.title}
                ref={(el) => void (heads.current[i] = el)}
                className={`chapters-head ${i > 0 ? "is-later" : ""}`}
              >
                <p className="chapters-num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")} / {String(letter.chapters.length).padStart(2, "0")}
                </p>
                <h2>{c.title}</h2>
              </div>
            ))}
          </div>

          <div className="chapters-scene">
            <div ref={device} className="chapters-device">
              <div className="chapters-tabs" aria-hidden="true">
                {letter.chapters.map((c, i) => (
                  <span
                    key={c.tab}
                    ref={(el) => void (tabs.current[i] = el)}
                    className={`chapters-tab ${i === 0 ? "is-active" : ""}`}
                  >
                    {c.tab}
                  </span>
                ))}
              </div>
              <div className="chapters-views">
                {letter.chapters.map((c, i) => (
                  <article
                    key={c.title}
                    ref={(el) => void (views.current[i] = el)}
                    className={`chapters-view ${i > 0 ? "is-later" : ""}`}
                  >
                    <p className="chapters-body">{c.body}</p>
                    <dl className="chapters-facts">
                      {c.facts.map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Closing />
    </section>
  );
}
